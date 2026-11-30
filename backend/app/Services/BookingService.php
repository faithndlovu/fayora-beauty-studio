<?php

namespace App\Services;

use App\Exceptions\SlotUnavailableException;
use App\Mail\AppointmentMail;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Service;
use App\Models\Stylist;
use App\Support\Phone;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Creates and reschedules appointments safely.
 *
 * Double-booking protection: inside a database transaction we lock the candidate
 * stylists' rows (SELECT ... FOR UPDATE). Two customers trying to book the same
 * stylist at the same moment are therefore processed one after the other; the
 * second one re-checks availability, sees the slot is taken, and gets HTTP 409.
 */
class BookingService
{
    public function __construct(private AvailabilityService $availability) {}

    /**
     * @param array{service_id:int, stylist_id?:?int, date:string, start_time:string, name:string, phone:string, email?:?string, notes?:?string} $data
     */
    public function book(array $data, bool $byStaff = false, string $status = 'pending'): Appointment
    {
        $service = Service::active()->findOrFail($data['service_id']);
        $requestedStylist = $data['stylist_id'] ?? null;
        $time = substr($data['start_time'], 0, 5);

        $appointment = DB::transaction(function () use ($data, $service, $requestedStylist, $time, $byStaff, $status) {
            $this->lockStylists($service, $requestedStylist);

            $slot = collect($this->availability->slots($service, $data['date'], $requestedStylist, null, ! $byStaff))
                ->firstWhere('time', $time);

            if (! $slot) {
                throw new SlotUnavailableException;
            }

            $customer = Customer::firstOrNew(['phone' => Phone::normalize($data['phone'])]);
            $customer->name = $data['name'];
            if (! empty($data['email'])) {
                $customer->email = $data['email'];
            }
            $customer->save();

            return Appointment::create([
                'customer_id' => $customer->id,
                'service_id' => $service->id,
                'stylist_id' => $requestedStylist ?: $slot['stylist_ids'][0],
                'date' => $data['date'],
                'start_time' => $slot['time'].':00',
                'end_time' => $slot['end_time'].':00',
                'price' => $service->price,
                'duration_minutes' => $service->duration_minutes,
                'status' => $status,
                'confirmed_at' => $status === 'confirmed' ? now() : null,
                'notes' => $data['notes'] ?? null,
            ]);
        });

        $appointment->load(['customer', 'service.category', 'stylist']);
        $this->notify($appointment, $status === 'confirmed' ? 'confirmed' : 'received');

        return $appointment;
    }

    public function reschedule(Appointment $appointment, string $date, string $startTime, ?int $stylistId = null): Appointment
    {
        if (! in_array($appointment->status, ['pending', 'confirmed'], true)) {
            throw ValidationException::withMessages(['status' => 'Only pending or confirmed appointments can be rescheduled.']);
        }

        $service = $appointment->service;
        $stylistId ??= $appointment->stylist_id;
        $time = substr($startTime, 0, 5);

        DB::transaction(function () use ($appointment, $service, $stylistId, $date, $time) {
            $this->lockStylists($service, $stylistId);

            $slot = collect($this->availability->slots($service, $date, $stylistId, $appointment->id, false))
                ->firstWhere('time', $time);

            if (! $slot) {
                throw new SlotUnavailableException('That stylist is not available at the selected time.');
            }

            $appointment->update([
                'stylist_id' => $stylistId,
                'date' => $date,
                'start_time' => $slot['time'].':00',
                'end_time' => $slot['end_time'].':00',
            ]);
        });

        $appointment->refresh()->load(['customer', 'service.category', 'stylist']);
        $this->notify($appointment, 'rescheduled');

        return $appointment;
    }

    public function changeStatus(Appointment $appointment, string $status, ?string $reason = null): Appointment
    {
        if (! $appointment->canTransitionTo($status)) {
            throw ValidationException::withMessages([
                'status' => "An appointment that is {$appointment->status} cannot be marked as {$status}.",
            ]);
        }
        if ($status === 'completed' && Carbon::parse($appointment->date->toDateString().' '.$appointment->start_time)->isFuture()) {
            throw ValidationException::withMessages(['status' => 'An appointment cannot be completed before it has started.']);
        }

        $appointment->status = $status;
        match ($status) {
            'confirmed' => $appointment->confirmed_at = now(),
            'completed' => $appointment->completed_at = now(),
            'cancelled' => [$appointment->cancelled_at = now(), $appointment->cancellation_reason = $reason],
            default => null,
        };
        $appointment->save();
        $appointment->load(['customer', 'service.category', 'stylist']);

        if (in_array($status, ['confirmed', 'cancelled'], true)) {
            $this->notify($appointment, $status);
        }

        return $appointment;
    }

    /** Lock stylist rows in a consistent order (by id) to serialise competing bookings without deadlocks. */
    private function lockStylists(Service $service, ?int $stylistId): void
    {
        $ids = $service->stylists()->active()
            ->when($stylistId, fn ($q) => $q->whereKey($stylistId))
            ->pluck('stylists.id');

        if ($ids->isEmpty()) {
            throw ValidationException::withMessages(['stylist_id' => 'No stylist offers this service. Please choose another stylist or service.']);
        }

        Stylist::whereIn('id', $ids)->orderBy('id')->lockForUpdate()->get();
    }

    /** Emails the customer (if they gave an email). Mail problems never break a booking. */
    private function notify(Appointment $appointment, string $kind): void
    {
        if (! $appointment->customer?->email) {
            return;
        }
        try {
            Mail::to($appointment->customer->email)->send(new AppointmentMail($appointment, $kind));
        } catch (Throwable $e) {
            report($e);
        }
    }
}
