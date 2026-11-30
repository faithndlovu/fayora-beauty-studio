<?php

namespace App\Http\Resources;

use App\Models\WorkingHour;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StylistResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'title' => $this->title,
            'bio' => $this->bio,
            'photo_url' => $this->photo_url,
            'phone' => $this->when($request->user() !== null, $this->phone),
            'email' => $this->when($request->user() !== null, $this->email),
            'is_active' => $this->is_active,
            'service_ids' => $this->whenLoaded('services', fn () => $this->services->pluck('id')->values()),
            'services' => $this->whenLoaded('services', fn () => $this->services->map(fn ($s) => ['id' => $s->id, 'name' => $s->name])->values()),
            'working_hours' => $this->whenLoaded('workingHours', fn () => $this->workingHours->sortBy('day_of_week')
                ->map(fn (WorkingHour $h) => $h->toPublicArray())->values()),
            'upcoming_appointments' => $this->whenCounted('appointments'),
        ];
    }
}
