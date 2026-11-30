<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceResource;
use App\Http\Resources\StylistResource;
use App\Models\Category;
use App\Models\Service;
use App\Models\Stylist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    /** Categories with their active services: the "Services & pricing" page. */
    public function categories(): JsonResponse
    {
        $categories = Category::orderBy('sort_order')->orderBy('name')
            ->with(['services' => fn ($q) => $q->active()->orderBy('price')])
            ->get();

        return response()->json($categories->map(fn (Category $c) => [
            'id' => $c->id,
            'name' => $c->name,
            'slug' => $c->slug,
            'description' => $c->description,
            'icon' => $c->icon,
            'services' => ServiceResource::collection($c->services),
        ]));
    }

    public function services(Request $request)
    {
        $services = Service::active()
            ->with(['category', 'stylists' => fn ($q) => $q->active()])
            ->when($request->filled('category'), fn ($q) => $q->whereHas('category', fn ($c) => $c->where('slug', $request->category)))
            ->when($request->boolean('featured'), fn ($q) => $q->where('is_featured', true))
            ->orderBy('category_id')->orderBy('price')
            ->get();

        return ServiceResource::collection($services);
    }

    public function service(Service $service)
    {
        abort_unless($service->is_active, 404);

        return new ServiceResource($service->load(['category', 'stylists' => fn ($q) => $q->active()]));
    }

    /** Active stylists, optionally only those who offer a given service. */
    public function stylists(Request $request)
    {
        $stylists = Stylist::active()
            ->with('services:id,name')
            ->when($request->filled('service_id'), fn ($q) => $q->whereHas('services', fn ($s) => $s->whereKey($request->integer('service_id'))))
            ->orderBy('name')
            ->get();

        return StylistResource::collection($stylists);
    }
}
