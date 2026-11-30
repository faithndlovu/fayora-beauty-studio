<?php

namespace Tests;

use App\Models\Category;
use App\Models\Service;
use App\Models\Setting;
use App\Models\Stylist;
use App\Models\User;
use App\Models\WorkingHour;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Setting::flushCache();
    }

    /** Salon open 09:00-17:00 Monday to Saturday, closed Sunday. */
    protected function salonHours(): void
    {
        foreach (range(0, 6) as $day) {
            WorkingHour::create([
                'stylist_id' => null, 'day_of_week' => $day, 'is_closed' => $day === 0,
                'opens_at' => $day === 0 ? null : '09:00', 'closes_at' => $day === 0 ? null : '17:00',
            ]);
        }
    }

    protected function service(int $minutes = 60, float $price = 300): Service
    {
        $category = Category::firstOrCreate(['slug' => 'hair'], ['name' => 'Hair', 'icon' => 'scissors']);

        return Service::create([
            'category_id' => $category->id, 'name' => "Service {$minutes}", 'slug' => 'service-'.uniqid(),
            'price' => $price, 'duration_minutes' => $minutes, 'is_active' => true,
        ]);
    }

    protected function stylist(Service ...$services): Stylist
    {
        $stylist = Stylist::create(['name' => 'Stylist '.uniqid(), 'is_active' => true]);
        $stylist->services()->sync(collect($services)->pluck('id'));

        return $stylist;
    }

    /** A Tuesday at least a week from now, so "minimum notice" rules never interfere. */
    protected function nextTuesday(): string
    {
        return Carbon::today()->addWeek()->next(Carbon::TUESDAY)->toDateString();
    }

    protected function actingAsAdmin(): User
    {
        $user = User::factory()->admin()->create();
        Sanctum::actingAs($user);

        return $user;
    }

    protected function actingAsStaff(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        return $user;
    }
}
