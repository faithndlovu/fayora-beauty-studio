<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Service;
use App\Models\Stylist;
use App\Models\WorkingHour;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

/**
 * Works out which start times are free for a service on a given day.
 *
 * A slot is available for a stylist when:
 *  - the salon is open that day and the stylist is working,
 *  - the whole service fits inside both the salon's and the stylist's hours,
 *  - it does not overlap any of the stylist's pending/confirmed/completed appointments,
 *  - it is not in the past (plus a minimum notice period for online bookings).
 */
class AvailabilityService
{
    /**
     * @return array<int, array{time: string, end_time: string, stylist_ids: int[]}>
     */
    public function slots(
        Service $service,
        CarbonInterface|string $date,
        ?int $stylistId = null,
        ?int $ignoreAppointmentId = null,
        bool $forCustomer = true,
    ): array {
        $day = Carbon::parse($date instanceof CarbonInterface ? $date->toDateString() : $date)->startOfDay();
        $today = Carbon::today();

        if ($day->lt($today)) {
            return [];
        }
        if ($forCustomer && $day->gt($today->copy()->addDays(config('salon.max_days_ahead')))) {
            return [];
        }

        $salonHours = WorkingHour::whereNull('stylist_id')->where('day_of_week', $day->dayOfWeek)->first();
        if (! $salonHours || $salonHours->is_closed || ! $salonHours->opens_at || ! $salonHours->closes_at) {
            return [];
        }

        $stylists = $service->stylists()
            ->active()
            ->when($stylistId, fn ($q) => $q->whereKey($stylistId))
            ->with(['workingHours' => fn ($q) => $q->where('day_of_week', $day->dayOfWeek)])
            ->orderBy('stylists.id')
            ->get();

        $interval = max(5, (int) config('salon.slot_interval'));
        $duration = $service->duration_minutes;

        // Earliest start time allowed today (in minutes since midnight).
        $minStart = null;
        if ($day->isSameDay(Carbon::now())) {
            $now = Carbon::now();
            $minStart = $now->hour * 60 + $now->minute + ($forCustomer ? (int) config('salon.minimum_notice_minutes') : 0);
        }

        $slots = [];
        foreach ($stylists as $stylist) {
            [$open, $close] = $this->workingWindow($stylist, $salonHours);
            if ($open === null) {
                continue;
            }

            $busy = $this->busyPeriods($stylist->id, $day, $ignoreAppointmentId);

            for ($start = $open; $start + $duration <= $close; $start += $interval) {
                if ($minStart !== null && $start < $minStart) {
                    continue;
                }
                $end = $start + $duration;
                foreach ($busy as [$busyStart, $busyEnd]) {
                    if ($start < $busyEnd && $end > $busyStart) {
                        continue 2; // overlaps an existing appointment
                    }
                }
                $key = self::fromMinutes($start);
                $slots[$key] ??= ['time' => $key, 'end_time' => self::fromMinutes($end), 'stylist_ids' => []];
                $slots[$key]['stylist_ids'][] = $stylist->id;
            }
        }

        ksort($slots);

        return array_values($slots);
    }

    /** @return array{0: ?int, 1: ?int} opening and closing minutes, or [null, null] if not working */
    private function workingWindow(Stylist $stylist, WorkingHour $salon): array
    {
        $open = self::toMinutes($salon->opens_at);
        $close = self::toMinutes($salon->closes_at);

        $own = $stylist->workingHours->first();
        if ($own) {
            if ($own->is_closed || ! $own->opens_at || ! $own->closes_at) {
                return [null, null];
            }
            $open = max($open, self::toMinutes($own->opens_at));
            $close = min($close, self::toMinutes($own->closes_at));
        }

        return $open < $close ? [$open, $close] : [null, null];
    }

    /** @return array<int, array{0: int, 1: int}> */
    private function busyPeriods(int $stylistId, Carbon $day, ?int $ignoreAppointmentId): array
    {
        return Appointment::blocking()
            ->where('stylist_id', $stylistId)
            ->whereDate('date', $day->toDateString())
            ->when($ignoreAppointmentId, fn ($q) => $q->whereKeyNot($ignoreAppointmentId))
            ->get(['start_time', 'end_time'])
            ->map(fn ($a) => [self::toMinutes($a->start_time), self::toMinutes($a->end_time)])
            ->all();
    }

    public static function toMinutes(string $time): int
    {
        [$h, $m] = array_map('intval', explode(':', $time));

        return $h * 60 + $m;
    }

    public static function fromMinutes(int $minutes): string
    {
        return sprintf('%02d:%02d', intdiv($minutes, 60), $minutes % 60);
    }
}
