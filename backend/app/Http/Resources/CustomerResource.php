<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'notes' => $this->notes,
            'appointments_count' => (int) ($this->appointments_count ?? 0),
            'completed_count' => (int) ($this->completed_count ?? 0),
            'total_spent' => (float) ($this->total_spent ?? 0),
            'last_visit' => $this->last_visit ? substr((string) $this->last_visit, 0, 10) : null,
            'next_visit' => $this->next_visit ? substr((string) $this->next_visit, 0, 10) : null,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
