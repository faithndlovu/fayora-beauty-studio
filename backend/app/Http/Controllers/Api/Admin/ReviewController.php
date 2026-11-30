<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReviewController extends Controller
{
    public function index(Request $request)
    {
        $request->validate(['status' => ['nullable', Rule::in(['pending', 'approved', 'rejected'])]]);

        $reviews = Review::with('service:id,name')
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->orderByRaw("CASE status WHEN 'pending' THEN 0 ELSE 1 END")
            ->latest()->paginate($request->integer('per_page', 20));

        return ReviewResource::collection($reviews)->additional([
            'counts' => Review::selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status'),
        ]);
    }

    public function updateStatus(Request $request, Review $review)
    {
        $data = $request->validate(['status' => ['required', Rule::in(['approved', 'rejected', 'pending'])]]);
        $review->update(['status' => $data['status'], 'reviewed_at' => now()]);

        return new ReviewResource($review->load('service:id,name'));
    }

    public function destroy(Review $review): JsonResponse
    {
        $review->delete();

        return response()->json(['message' => 'Review deleted.']);
    }
}
