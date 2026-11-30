<?php

namespace App\Models;

use App\Support\Phone;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Appointment extends Model
{
    public const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

    /** Allowed status changes in the booking workflow. */
    public const TRANSITIONS = [
        'pending' => ['confirmed', 'cancelled'],
        'confirmed' => ['completed', 'cancelled'],
        'completed' => [],
        'cancelled' => [],
    ];

    protected $fillable = [
        'reference', 'customer_id', 'service_id', 'stylist_id', 'date', 'start_time', 'end_time',
        'price', 'duration_minutes', 'status', 'notes', 'admin_notes', 'cancellation_reason',
        'confirmed_at', 'completed_at', 'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date:Y-m-d',
            'price' => 'decimal:2',
            'duration_minutes' => 'integer',
            'confirmed_at' => 'datetime',
            'completed_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Appointment $appointment) {
            $appointment->reference ??= static::generateReference();
        });
    }

    public static function generateReference(): string
    {
        do {
            // No 0/O/1/I so references are easy to read out over the phone.
            $code = 'FAY-'.Str::upper(substr(str_shuffle(str_repeat('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 3)), 0, 6));
        } while (static::where('reference', $code)->exists());

        return $code;
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function stylist(): BelongsTo
    {
        return $this->belongsTo(Stylist::class);
    }

    /** Appointments that take up a stylist's time (not cancelled). */
    public function scopeBlocking(Builder $query): Builder
    {
        return $query->whereIn('status', config('salon.blocking_statuses'));
    }

    public function canTransitionTo(string $status): bool
    {
        return in_array($status, self::TRANSITIONS[$this->status] ?? [], true);
    }

    /** wa.me link that opens WhatsApp with a confirmation message to the customer. */
    public function whatsappMessageUrl(): ?string
    {
        $number = Phone::toWhatsApp($this->customer?->phone);
        if (! $number) {
            return null;
        }

        $salon = Setting::get('salon_name', config('app.name'));
        $date = $this->date->format('l j F Y');
        $time = substr($this->start_time, 0, 5);
        $text = match ($this->status) {
            'confirmed' => "Hi {$this->customer->name}, your {$this->service->name} appointment at {$salon} is confirmed for {$date} at {$time} with {$this->stylist->name}. Reference: {$this->reference}. See you soon!",
            'cancelled' => "Hi {$this->customer->name}, unfortunately your {$this->service->name} appointment on {$date} at {$time} ({$this->reference}) has been cancelled. Please reply to rebook.",
            default => "Hi {$this->customer->name}, thank you for booking {$this->service->name} at {$salon} on {$date} at {$time}. Reference: {$this->reference}.",
        };

        return 'https://wa.me/'.$number.'?text='.rawurlencode($text);
    }
}
