<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Review;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $today = Carbon::today();
        $monthStart = $today->copy()->startOfMonth();
        $monthEnd = $today->copy()->endOfMonth();

        $statusCounts = Appointment::selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');
        $countFor = fn (string $s) => (int) ($statusCounts[$s] ?? 0);

        $revenueThisMonth = (float) Appointment::where('status', 'completed')
            ->whereDate('date', '>=', $monthStart->toDateString())->whereDate('date', '<=', $monthEnd->toDateString())->sum('price');
        $lastMonthStart = $monthStart->copy()->subMonthNoOverflow();
        $revenueLastMonth = (float) Appointment::where('status', 'completed')
            ->whereDate('date', '>=', $lastMonthStart->toDateString())->whereDate('date', '<=', $lastMonthStart->copy()->endOfMonth()->toDateString())->sum('price');
        $expectedThisMonth = (float) Appointment::where('status', 'confirmed')
            ->whereDate('date', '>=', $today->toDateString())->whereDate('date', '<=', $monthEnd->toDateString())->sum('price');

        // Revenue for the last 6 months (grouped in PHP so it works on MySQL and SQLite).
        $sixMonthsAgo = $monthStart->copy()->subMonthsNoOverflow(5);
        $completed = Appointment::where('status', 'completed')->whereDate('date', '>=', $sixMonthsAgo->toDateString())->get(['date', 'price']);
        $revenueByMonth = collect(range(5, 0))->map(function (int $back) use ($monthStart, $completed) {
            $m = $monthStart->copy()->subMonthsNoOverflow($back);
            $rows = $completed->filter(fn ($a) => $a->date->format('Y-m') === $m->format('Y-m'));

            return ['month' => $m->format('Y-m'), 'label' => $m->format('M'), 'revenue' => (float) $rows->sum('price'), 'appointments' => $rows->count()];
        })->values();

        $popular = Appointment::where('status', '!=', 'cancelled')
            ->whereDate('date', '>=', $today->copy()->subDays(90)->toDateString())
            ->selectRaw('service_id, COUNT(*) as bookings, SUM(price) as revenue')
            ->groupBy('service_id')->orderByDesc('bookings')->limit(5)
            ->with('service:id,name')->get()
            ->map(fn ($r) => ['service_id' => $r->service_id, 'name' => $r->service?->name, 'bookings' => (int) $r->bookings, 'revenue' => (float) $r->revenue]);

        $todays = Appointment::with(['customer', 'service', 'stylist'])
            ->whereDate('date', $today->toDateString())->where('status', '!=', 'cancelled')
            ->orderBy('start_time')->get();

        $pending = Appointment::with(['customer', 'service', 'stylist'])
            ->where('status', 'pending')->whereDate('date', '>=', $today->toDateString())
            ->orderBy('date')->orderBy('start_time')->limit(6)->get();

        return response()->json([
            'appointments' => [
                'total' => $statusCounts->sum(),
                'pending' => $countFor('pending'),
                'confirmed' => $countFor('confirmed'),
                'completed' => $countFor('completed'),
                'cancelled' => $countFor('cancelled'),
                'today' => $todays->count(),
            ],
            'revenue' => [
                'this_month' => $revenueThisMonth,
                'last_month' => $revenueLastMonth,
                'expected_this_month' => $expectedThisMonth,
                'change_percent' => $revenueLastMonth > 0 ? round((($revenueThisMonth - $revenueLastMonth) / $revenueLastMonth) * 100) : null,
                'by_month' => $revenueByMonth,
            ],
            'customers' => [
                'total' => Customer::count(),
                'new_this_month' => Customer::where('created_at', '>=', $monthStart)->count(),
            ],
            'reviews' => [
                'average' => round((float) Review::approved()->avg('rating'), 1),
                'pending' => Review::where('status', 'pending')->count(),
            ],
            'popular_services' => $popular,
            'today_schedule' => AppointmentResource::collection($todays),
            'needs_confirmation' => AppointmentResource::collection($pending),
        ]);
    }
}
