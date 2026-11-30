<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\StylistResource;
use App\Models\Stylist;
use App\Models\WorkingHour;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/** Staff profiles, which services they offer and their weekly availability. */
class StylistController extends Controller
{
    public function index()
    {
        $stylists = Stylist::with(['services:id,name', 'workingHours'])
            ->withCount(['appointments' => fn ($q) => $q->blocking()->whereDate('date', '>=', now()->toDateString())])
            ->orderByDesc('is_active')->orderBy('name')->get();

        return StylistResource::collection($stylists);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $stylist = DB::transaction(function () use ($data, $request) {
            $stylist = Stylist::create($data);
            $stylist->services()->sync($request->input('service_ids', []));
            if ($request->has('working_hours')) {
                $this->saveHours($stylist, $request->input('working_hours'));
            }

            return $stylist;
        });

        return (new StylistResource($stylist->load(['services:id,name', 'workingHours'])))->response()->setStatusCode(201);
    }

    public function update(Request $request, Stylist $stylist)
    {
        $data = $this->validated($request);
        DB::transaction(function () use ($stylist, $data, $request) {
            $stylist->update($data);
            if ($request->has('service_ids')) {
                $stylist->services()->sync($request->input('service_ids', []));
            }
            if ($request->has('working_hours')) {
                $this->saveHours($stylist, $request->input('working_hours'));
            }
        });

        return new StylistResource($stylist->load(['services:id,name', 'workingHours']));
    }

    public function uploadPhoto(Request $request, Stylist $stylist)
    {
        $request->validate(['photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096']]);

        if ($stylist->photo_path) {
            Storage::disk('public')->delete($stylist->photo_path);
        }
        $stylist->update(['photo_path' => $request->file('photo')->store('stylists', 'public')]);

        return new StylistResource($stylist->load(['services:id,name', 'workingHours']));
    }

    /** Stylists with appointment history are deactivated rather than deleted. */
    public function destroy(Stylist $stylist): JsonResponse
    {
        if ($stylist->appointments()->exists()) {
            $stylist->update(['is_active' => false]);

            return response()->json(['message' => 'This stylist has appointments, so they were deactivated instead of deleted.', 'deactivated' => true]);
        }
        if ($stylist->photo_path) {
            Storage::disk('public')->delete($stylist->photo_path);
        }
        $stylist->delete();

        return response()->json(['message' => 'Stylist deleted.', 'deactivated' => false]);
    }

    private function validated(Request $request): array
    {
        $request->validate([
            'service_ids' => ['array'],
            'service_ids.*' => ['integer', 'exists:services,id'],
            'working_hours' => ['array'],
            'working_hours.*.day_of_week' => ['required', 'integer', 'between:0,6'],
            'working_hours.*.mode' => ['required', Rule::in(['salon', 'off', 'custom'])],
            'working_hours.*.opens_at' => ['nullable', 'required_if:working_hours.*.mode,custom', 'date_format:H:i'],
            'working_hours.*.closes_at' => ['nullable', 'required_if:working_hours.*.mode,custom', 'date_format:H:i', 'after:working_hours.*.opens_at'],
        ]);

        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'title' => ['nullable', 'string', 'max:100'],
            'bio' => ['nullable', 'string', 'max:1000'],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:150'],
            'is_active' => ['boolean'],
        ]);
    }

    /**
     * Each day is one of: "salon" (same as salon hours, no row stored), "off", or "custom" times.
     *
     * @param array<int, array{day_of_week:int, mode:string, opens_at?:?string, closes_at?:?string}> $days
     */
    private function saveHours(Stylist $stylist, array $days): void
    {
        foreach ($days as $day) {
            $match = ['stylist_id' => $stylist->id, 'day_of_week' => (int) $day['day_of_week']];
            match ($day['mode']) {
                'salon' => WorkingHour::where($match)->delete(),
                'off' => WorkingHour::updateOrCreate($match, ['is_closed' => true, 'opens_at' => null, 'closes_at' => null]),
                'custom' => WorkingHour::updateOrCreate($match, ['is_closed' => false, 'opens_at' => $day['opens_at'], 'closes_at' => $day['closes_at']]),
            };
        }
    }
}
