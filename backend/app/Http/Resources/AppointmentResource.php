<?php

namespace App\Http\Resources;

use App\Models\Appointment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Appointment */
class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isStaff = $request->user() !== null;

        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'date' => $this->date->toDateString(),
            'start_time' => substr($this->start_time, 0, 5),
            'end_time' => substr($this->end_time, 0, 5),
            'duration_minutes' => $this->duration_minutes,
            'price' => (float) $this->price,
            'status' => $this->status,
            'notes' => $this->notes,
            'service' => $this->whenLoaded('service', fn () => [
                'id' => $this->service->id,
                'name' => $this->service->name,
                'category' => $this->service->relationLoaded('category') ? $this->service->category?->name : null,
            ]),
            'stylist' => $this->whenLoaded('stylist', fn () => [
                'id' => $this->stylist->id,
                'name' => $this->stylist->name,
                'photo_url' => $this->stylist->photo_url,
            ]),
            'customer' => $this->whenLoaded('customer', fn () => $isStaff
                ? ['id' => $this->customer->id, 'name' => $this->customer->name, 'phone' => $this->customer->phone, 'email' => $this->customer->email]
                : ['name' => $this->customer->name]),
            'allowed_transitions' => $this->when($isStaff, fn () => Appointment::TRANSITIONS[$this->status]),
            'admin_notes' => $this->when($isStaff, $this->admin_notes),
            'cancellation_reason' => $this->cancellation_reason,
            'whatsapp_url' => $this->when($isStaff && $this->relationLoaded('customer'), fn () => $this->whatsappMessageUrl()),
            'confirmed_at' => $this->confirmed_at?->toIso8601String(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
