<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\WorkingHour;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Business details and salon opening hours. */
class SettingsController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json([
            'settings' => Setting::allValues(),
            'opening_hours' => $this->salonHours(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'salon_name' => ['required', 'string', 'max:100'],
            'tagline' => ['nullable', 'string', 'max:160'],
            'about' => ['nullable', 'string', 'max:2000'],
            'address' => ['nullable', 'string', 'max:200'],
            'city' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'whatsapp' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'map_query' => ['nullable', 'string', 'max:300'],
            'instagram' => ['nullable', 'url', 'max:200'],
            'facebook' => ['nullable', 'url', 'max:200'],
            'tiktok' => ['nullable', 'url', 'max:200'],
            'booking_notice' => ['nullable', 'string', 'max:300'],
        ]);

        Setting::setMany($data);

        return $this->show();
    }

    public function updateHours(Request $request): JsonResponse
    {
        $request->validate([
            'opening_hours' => ['required', 'array', 'size:7'],
            'opening_hours.*.day_of_week' => ['required', 'integer', 'between:0,6', 'distinct'],
            'opening_hours.*.is_closed' => ['required', 'boolean'],
            'opening_hours.*.opens_at' => ['nullable', 'required_if:opening_hours.*.is_closed,false', 'date_format:H:i'],
            'opening_hours.*.closes_at' => ['nullable', 'required_if:opening_hours.*.is_closed,false', 'date_format:H:i', 'after:opening_hours.*.opens_at'],
        ]);

        foreach ($request->input('opening_hours') as $day) {
            $closed = filter_var($day['is_closed'], FILTER_VALIDATE_BOOLEAN);
            $row = WorkingHour::whereNull('stylist_id')->where('day_of_week', $day['day_of_week'])->first()
                ?? new WorkingHour(['stylist_id' => null, 'day_of_week' => $day['day_of_week']]);
            $row->fill([
                'is_closed' => $closed,
                'opens_at' => $closed ? null : $day['opens_at'],
                'closes_at' => $closed ? null : $day['closes_at'],
            ])->save();
        }

        return $this->show();
    }

    private function salonHours()
    {
        return WorkingHour::whereNull('stylist_id')->orderBy('day_of_week')->get()->map(fn ($h) => $h->toPublicArray());
    }
}
