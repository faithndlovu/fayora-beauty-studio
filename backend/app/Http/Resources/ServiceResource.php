<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ServiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
                'icon' => $this->category->icon,
            ]),
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price' => (float) $this->price,
            'price_from' => $this->price_from,
            'duration_minutes' => $this->duration_minutes,
            'is_featured' => $this->is_featured,
            'is_active' => $this->is_active,
            'stylists' => $this->whenLoaded('stylists', fn () => $this->stylists->map(fn ($s) => [
                'id' => $s->id, 'name' => $s->name, 'title' => $s->title, 'photo_url' => $s->photo_url, 'is_active' => $s->is_active,
            ])->values()),
            'bookings_count' => $this->whenCounted('appointments'),
        ];
    }
}
