<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AppointmentResource;
use App\Http\Resources\CustomerResource;
use App\Models\Appointment;
use App\Models\Customer;
use App\Support\Phone;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $customers = $this->withStats(Customer::query())
            ->when($request->search, fn ($q, $t) => $q->where(fn ($w) => $w->where('name', 'like', "%{$t}%")
                ->orWhere('phone', 'like', '%'.Phone::normalize($t).'%')->orWhere('email', 'like', "%{$t}%")))
            ->orderBy($request->input('sort') === 'spent' ? 'total_spent' : 'name', $request->input('sort') === 'spent' ? 'desc' : 'asc')
            ->paginate($request->integer('per_page', 20));

        return CustomerResource::collection($customers);
    }

    public function show(int $id): JsonResponse
    {
        $customer = $this->withStats(Customer::query())->findOrFail($id);
        $appointments = Appointment::with(['service', 'stylist', 'customer'])->where('customer_id', $id)
            ->orderByDesc('date')->orderByDesc('start_time')->get();

        return response()->json([
            'customer' => new CustomerResource($customer),
            'appointments' => AppointmentResource::collection($appointments),
            'reviews' => $customer->reviews()->latest()->get(['id', 'rating', 'comment', 'status', 'created_at']),
        ]);
    }

    public function update(Request $request, Customer $customer)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9\s\-()]{9,20}$/'],
            'email' => ['nullable', 'email', 'max:150'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $data['phone'] = Phone::normalize($data['phone']);
        $request->merge(['phone' => $data['phone']])->validate([
            'phone' => [Rule::unique('customers', 'phone')->ignore($customer->id)],
        ]);
        $customer->update($data);

        return new CustomerResource($this->withStats(Customer::query())->find($customer->id));
    }

    /** Adds visit counts, total spent and last/next visit via sub-queries. */
    private function withStats(Builder $query): Builder
    {
        $today = now()->toDateString();

        return $query
            ->withCount('appointments')
            ->withCount(['appointments as completed_count' => fn ($q) => $q->where('status', 'completed')])
            ->withSum(['appointments as total_spent' => fn ($q) => $q->where('status', 'completed')], 'price')
            ->withMax(['appointments as last_visit' => fn ($q) => $q->where('status', 'completed')], 'date')
            ->withMin(['appointments as next_visit' => fn ($q) => $q->whereIn('status', ['pending', 'confirmed'])->whereDate('date', '>=', $today)], 'date');
    }
}
