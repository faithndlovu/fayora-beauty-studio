<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Services\AvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AvailabilityController extends Controller
{
    /** GET /api/availability?service_id=1&date=2026-12-05&stylist_id=2 */
    public function __invoke(Request $request, AvailabilityService $availability): JsonResponse
    {
        $data = $request->validate([
            'service_id' => ['required', 'integer', 'exists:services,id'],
            'date' => ['required', 'date_format:Y-m-d'],
            'stylist_id' => ['nullable', 'integer', 'exists:stylists,id'],
            'ignore_appointment_id' => ['nullable', 'integer'],
        ]);

        $service = Service::active()->findOrFail($data['service_id']);
        $staff = $request->user('sanctum') !== null;

        $slots = $availability->slots(
            $service,
            $data['date'],
            $data['stylist_id'] ?? null,
            $staff ? ($data['ignore_appointment_id'] ?? null) : null,
            forCustomer: ! $staff,
        );

        return response()->json([
            'date' => $data['date'],
            'service_id' => $service->id,
            'duration_minutes' => $service->duration_minutes,
            'slots' => $slots,
        ]);
    }
}
