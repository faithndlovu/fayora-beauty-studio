<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\GalleryImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GalleryController extends Controller
{
    /** GET /api/gallery?category=braids&type=before_after&featured=1 */
    public function __invoke(Request $request): JsonResponse
    {
        $images = GalleryImage::with('category:id,name,slug')
            ->when($request->filled('category'), fn ($q) => $q->whereHas('category', fn ($c) => $c->where('slug', $request->category)))
            ->when($request->input('type') === 'before_after', fn ($q) => $q->whereNotNull('before_image_path'))
            ->when($request->boolean('featured'), fn ($q) => $q->where('is_featured', true))
            ->orderBy('sort_order')->latest('id')
            ->get();

        return response()->json($images);
    }
}
