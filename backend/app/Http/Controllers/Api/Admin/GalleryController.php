<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class GalleryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            GalleryImage::with('category:id,name,slug')
                ->when($request->category_id, fn ($q, $id) => $q->where('category_id', $id))
                ->orderBy('sort_order')->latest('id')->get()
        );
    }

    /** Multipart upload: image (required), before_image (optional, for before-and-after posts). */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'caption' => ['nullable', 'string', 'max:255'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'is_featured' => ['nullable', 'boolean'],
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:6144'],
            'before_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:6144'],
        ]);

        $image = GalleryImage::create([
            'title' => $data['title'],
            'caption' => $data['caption'] ?? null,
            'category_id' => $data['category_id'] ?? null,
            'is_featured' => $request->boolean('is_featured'),
            'image_path' => $request->file('image')->store('gallery', 'public'),
            'before_image_path' => $request->hasFile('before_image') ? $request->file('before_image')->store('gallery', 'public') : null,
            'sort_order' => (int) GalleryImage::max('sort_order') + 1,
        ]);

        return response()->json($image->load('category:id,name,slug'), 201);
    }

    /** Update details; send new files (multipart, POST) to replace images. */
    public function update(Request $request, GalleryImage $image): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'caption' => ['nullable', 'string', 'max:255'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'is_featured' => ['nullable', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:6144'],
            'before_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:6144'],
            'remove_before_image' => ['nullable', 'boolean'],
        ]);

        $updates = [
            'title' => $data['title'],
            'caption' => $data['caption'] ?? null,
            'category_id' => $data['category_id'] ?? null,
            'is_featured' => $request->boolean('is_featured'),
        ];
        if (isset($data['sort_order'])) {
            $updates['sort_order'] = $data['sort_order'];
        }
        if ($request->hasFile('image')) {
            Storage::disk('public')->delete($image->image_path);
            $updates['image_path'] = $request->file('image')->store('gallery', 'public');
        }
        if ($request->hasFile('before_image') || $request->boolean('remove_before_image')) {
            if ($image->before_image_path) {
                Storage::disk('public')->delete($image->before_image_path);
            }
            $updates['before_image_path'] = $request->hasFile('before_image') ? $request->file('before_image')->store('gallery', 'public') : null;
        }
        $image->update($updates);

        return response()->json($image->load('category:id,name,slug'));
    }

    public function destroy(GalleryImage $image): JsonResponse
    {
        Storage::disk('public')->delete(array_filter([$image->image_path, $image->before_image_path]));
        $image->delete();

        return response()->json(['message' => 'Image deleted.']);
    }
}
