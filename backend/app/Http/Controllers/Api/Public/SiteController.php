<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\Setting;
use App\Models\WorkingHour;
use Illuminate\Http\JsonResponse;

/** Business details, opening hours and headline stats for the public website. */
class SiteController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $hours = WorkingHour::whereNull('stylist_id')->orderBy('day_of_week')->get()
            ->map(fn (WorkingHour $h) => $h->toPublicArray());

        $approved = Review::approved();

        return response()->json([
            'settings' => Setting::allValues(),
            'opening_hours' => $hours,
            'reviews' => [
                'average' => round((float) $approved->clone()->avg('rating'), 1),
                'count' => $approved->clone()->count(),
            ],
        ]);
    }
}
