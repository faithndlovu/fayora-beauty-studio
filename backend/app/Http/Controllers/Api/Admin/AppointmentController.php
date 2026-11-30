<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Services\BookingService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AppointmentController extends Controller
{
    public function __construct(private BookingService $bookings) {}

    /**
     * Filters: status, date, from, to, stylist_id, search (name/phone/reference).
     * Pass calendar=1 with from/to to get every appointment in the range (no pagination).
     */
    public function index(Request $request)
    {
        $request->validate([
            'status' => ['nullable', Rule::in(Appointment::STATUSES)],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'stylist_id' => ['nullable', 'integer'],
        ]);

        $query = Appointment::with(['customer', 'service.category', 'stylist'])
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->date, fn ($q, $d) => $q->whereDate('date', $d))
            ->when($request->from, fn ($q, $d) => $q->whereDate('date', '>=', $d))
            ->when($request->to, fn ($q, $d) => $q->whereDate('date', '<=', $d))
            ->when($request->stylist_id, fn ($q, $id) => $q->where('stylist_id', $id))
            ->when($request->search, function ($q, $term) {
                $q->where(fn ($w) => $w->where('reference', 'like', "%{$term}%")
                    ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$term}%")->orWhere('phone', 'like', "%{$term}%")));
            });

        if ($request->boolean('calendar')) {
            return AppointmentResource::collection($query->orderBy('date')->orderBy('start_time')->limit(1000)->get());
        }

        $upcomingFirst = $request->input('sort', 'upcoming') === 'upcoming';
        $query->orderBy('date', $upcomingFirst ? 'asc' : 'desc')->orderBy('start_time', $upcomingFirst ? 'asc' : 'desc');

        return AppointmentResource::collection($query->paginate($request->integer('per_page', 15)));
    }

    /** Staff can add bookings taken by phone, WhatsApp or walk-in. */
    public function store(Request $request)
    {
        $data = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'stylist_id' => ['nullable', 'integer', 'exists:stylists,id'],
            'date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'start_time' => ['required', 'date_format:H:i'],
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9\s\-()]{9,20}$/'],
            'email' => ['nullable', 'email'],
            'notes' => ['nullable', 'string', 'max:500'],
            'confirm' => ['boolean'],
        ]);

        $appointment = $this->bookings->book($data, byStaff: true, status: $request->boolean('confirm', true) ? 'confirmed' : 'pending');

        return (new AppointmentResource($appointment))->response()->setStatusCode(201);
    }

    public function show(Appointment $appointment)
    {
        return new AppointmentResource($appointment->load(['customer', 'service.category', 'stylist']));
    }

    /** Confirm, complete or cancel. */
    public function updateStatus(Request $request, Appointment $appointment)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(Appointment::STATUSES)],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        return new AppointmentResource($this->bookings->changeStatus($appointment, $data['status'], $data['reason'] ?? null));
    }

    public function reschedule(Request $request, Appointment $appointment)
    {
        $data = $request->validate([
            'date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'start_time' => ['required', 'date_format:H:i'],
            'stylist_id' => ['nullable', 'integer', 'exists:stylists,id'],
        ]);

        return new AppointmentResource($this->bookings->reschedule($appointment, $data['date'], $data['start_time'], $data['stylist_id'] ?? null));
    }

    public function updateNotes(Request $request, Appointment $appointment)
    {
        $data = $request->validate(['admin_notes' => ['nullable', 'string', 'max:2000']]);
        $appointment->update($data);

        return new AppointmentResource($appointment->load(['customer', 'service.category', 'stylist']));
    }
}
