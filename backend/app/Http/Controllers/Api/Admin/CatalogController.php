<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceResource;
use App\Models\Category;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Services and categories (admin only). */
class CatalogController extends Controller
{
    public function services(Request $request)
    {
        $services = Service::with(['category', 'stylists'])->withCount('appointments')
            ->when($request->category_id, fn ($q, $id) => $q->where('category_id', $id))
            ->when($request->search, fn ($q, $t) => $q->where('name', 'like', "%{$t}%"))
            ->orderBy('category_id')->orderBy('name')->get();

        return ServiceResource::collection($services);
    }

    public function storeService(Request $request)
    {
        $data = $this->validateService($request);
        $service = Service::create($data + ['slug' => $this->uniqueSlug(Service::class, $data['name'])]);
        $service->stylists()->sync($request->input('stylist_ids', []));

        return (new ServiceResource($service->load(['category', 'stylists'])))->response()->setStatusCode(201);
    }

    public function updateService(Request $request, Service $service)
    {
        $data = $this->validateService($request);
        if ($data['name'] !== $service->name) {
            $data['slug'] = $this->uniqueSlug(Service::class, $data['name'], $service->id);
        }
        $service->update($data);
        if ($request->has('stylist_ids')) {
            $service->stylists()->sync($request->input('stylist_ids', []));
        }

        return new ServiceResource($service->load(['category', 'stylists']));
    }

    /** Services with booking history are deactivated instead of deleted, so past records stay intact. */
    public function destroyService(Service $service): JsonResponse
    {
        if ($service->appointments()->exists()) {
            $service->update(['is_active' => false]);

            return response()->json(['message' => 'This service has bookings, so it was hidden from the website instead of deleted.', 'deactivated' => true]);
        }
        $service->delete();

        return response()->json(['message' => 'Service deleted.', 'deactivated' => false]);
    }

    public function categories(): JsonResponse
    {
        return response()->json(Category::withCount('services')->orderBy('sort_order')->orderBy('name')->get());
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $data = $this->validateCategory($request);
        $category = Category::create($data + ['slug' => $this->uniqueSlug(Category::class, $data['name'])]);

        return response()->json($category, 201);
    }

    public function updateCategory(Request $request, Category $category): JsonResponse
    {
        $data = $this->validateCategory($request, $category);
        if ($data['name'] !== $category->name) {
            $data['slug'] = $this->uniqueSlug(Category::class, $data['name'], $category->id);
        }
        $category->update($data);

        return response()->json($category);
    }

    public function destroyCategory(Category $category): JsonResponse
    {
        if ($category->services()->exists()) {
            return response()->json(['message' => 'Move or delete this category’s services first.'], 422);
        }
        $category->delete();

        return response()->json(['message' => 'Category deleted.']);
    }

    private function validateService(Request $request): array
    {
        $request->validate([
            'stylist_ids' => ['array'],
            'stylist_ids.*' => ['integer', 'exists:stylists,id'],
        ]);

        return $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'price' => ['required', 'numeric', 'min:0', 'max:100000'],
            'price_from' => ['boolean'],
            'duration_minutes' => ['required', 'integer', 'min:15', 'max:720'],
            'is_featured' => ['boolean'],
            'is_active' => ['boolean'],
        ]);
    }

    private function validateCategory(Request $request, ?Category $category = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('categories', 'name')->ignore($category?->id)],
            'description' => ['nullable', 'string', 'max:500'],
            'icon' => ['nullable', 'string', 'max:40'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);
        $data['icon'] = ($data['icon'] ?? null) ?: ($category?->icon ?? 'sparkles');
        $data['sort_order'] = $data['sort_order'] ?? ($category?->sort_order ?? 0);

        return $data;
    }

    private function uniqueSlug(string $model, string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'item';
        $slug = $base;
        $i = 2;
        while ($model::where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}
