<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Models\Customer;
use App\Models\Review;
use App\Support\Phone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    /** Approved reviews plus the rating summary. */
    public function index(Request $request): JsonResponse
    {
        $reviews = Review::approved()->with('service:id,name')->latest()->paginate($request->integer('per_page', 12));

        $distribution = Review::approved()->selectRaw('rating, COUNT(*) as total')->groupBy('rating')->pluck('total', 'rating');

        return response()->json([
            'data' => ReviewResource::collection($reviews->items()),
            'meta' => [
                'current_page' => $reviews->currentPage(),
                'last_page' => $reviews->lastPage(),
                'total' => $reviews->total(),
            ],
            'summary' => [
                'average' => round((float) Review::approved()->avg('rating'), 1),
                'count' => Review::approved()->count(),
                'distribution' => collect(range(5, 1))->mapWithKeys(fn ($r) => [$r => (int) ($distribution[$r] ?? 0)]),
            ],
        ]);
    }

    /** New reviews are saved as "pending" until an admin approves them. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['required', 'string', 'min:10', 'max:1000'],
            'service_id' => ['nullable', 'integer', 'exists:services,id'],
            'phone' => ['nullable', 'string', 'max:20'],
        ]);

        $customer = ! empty($data['phone']) ? Customer::where('phone', Phone::normalize($data['phone']))->first() : null;

        Review::create([
            'name' => $data['name'],
            'rating' => $data['rating'],
            'comment' => $data['comment'],
            'service_id' => $data['service_id'] ?? null,
            'customer_id' => $customer?->id,
            'status' => 'pending',
        ]);

        return response()->json(['message' => 'Thank you! Your review will appear once it has been approved.'], 201);
    }
}
