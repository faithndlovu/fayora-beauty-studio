<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Customer;
use App\Models\WorkingHour;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    private function bookingPayload(array $overrides = []): array
    {
        return array_merge([
            'date' => $this->nextTuesday(),
            'start_time' => '10:00',
            'name' => 'Naledi Sithole',
            'phone' => '082 123 4567',
            'email' => 'naledi@example.com',
            'notes' => 'First visit',
        ], $overrides);
    }

    public function test_availability_lists_slots_within_opening_hours(): void
    {
        $this->salonHours();
        $service = $this->service(90);
        $this->stylist($service);

        $res = $this->getJson("/api/availability?service_id={$service->id}&date={$this->nextTuesday()}")->assertOk();

        $times = collect($res->json('slots'))->pluck('time');
        $this->assertSame('09:00', $times->first());
        $this->assertSame('15:30', $times->last()); // 15:30 + 90 min = 17:00 closing
        $this->assertNotContains('16:00', $times);
    }

    public function test_no_slots_on_closed_days_or_stylist_days_off(): void
    {
        $this->salonHours();
        $service = $this->service();
        $stylist = $this->stylist($service);
        $sunday = Carbon::today()->addWeek()->next(Carbon::SUNDAY)->toDateString();

        $this->getJson("/api/availability?service_id={$service->id}&date={$sunday}")->assertOk()->assertJsonCount(0, 'slots');

        WorkingHour::create(['stylist_id' => $stylist->id, 'day_of_week' => 2, 'is_closed' => true]);
        $this->getJson("/api/availability?service_id={$service->id}&date={$this->nextTuesday()}")->assertOk()->assertJsonCount(0, 'slots');
    }

    public function test_customer_can_book_and_appointment_starts_as_pending(): void
    {
        $this->salonHours();
        $service = $this->service(60, 450);
        $stylist = $this->stylist($service);

        $res = $this->postJson('/api/bookings', $this->bookingPayload(['service_id' => $service->id, 'stylist_id' => $stylist->id]))
            ->assertCreated()
            ->assertJsonPath('status', 'pending')
            ->assertJsonPath('start_time', '10:00')
            ->assertJsonPath('end_time', '11:00')
            ->assertJsonPath('price', fn ($price) => (float) $price === 450.0);

        $this->assertMatchesRegularExpression('/^FAY-[A-Z0-9]{6}$/', $res->json('reference'));
        $this->assertDatabaseHas('customers', ['phone' => '0821234567', 'name' => 'Naledi Sithole']);
    }

    public function test_double_booking_the_same_stylist_and_time_is_rejected(): void
    {
        $this->salonHours();
        $service = $this->service(60);
        $stylist = $this->stylist($service);
        $payload = $this->bookingPayload(['service_id' => $service->id, 'stylist_id' => $stylist->id]);

        $this->postJson('/api/bookings', $payload)->assertCreated();
        $this->postJson('/api/bookings', array_merge($payload, ['phone' => '0839876543', 'name' => 'Someone Else']))
            ->assertStatus(409);

        // An overlapping (not identical) start is also rejected: 10:30 overlaps 10:00-11:00.
        $this->postJson('/api/bookings', array_merge($payload, ['start_time' => '10:30', 'phone' => '0839876543']))
            ->assertStatus(409);

        $this->assertSame(1, Appointment::count());
    }

    public function test_booked_time_disappears_from_availability_and_returns_after_cancellation(): void
    {
        $this->salonHours();
        $service = $this->service(60);
        $stylist = $this->stylist($service);
        $date = $this->nextTuesday();

        $this->postJson('/api/bookings', $this->bookingPayload(['service_id' => $service->id, 'stylist_id' => $stylist->id]))->assertCreated();

        $slots = fn () => collect($this->getJson("/api/availability?service_id={$service->id}&stylist_id={$stylist->id}&date={$date}")->json('slots'))->pluck('time');
        $this->assertNotContains('10:00', $slots());
        $this->assertNotContains('09:30', $slots()); // 09:30-10:30 would overlap
        $this->assertContains('11:00', $slots());

        Appointment::first()->update(['status' => 'cancelled']);
        $this->assertContains('10:00', $slots());
    }

    public function test_any_stylist_booking_assigns_a_free_stylist(): void
    {
        $this->salonHours();
        $service = $this->service(60);
        $first = $this->stylist($service);
        $second = $this->stylist($service);
        $payload = $this->bookingPayload(['service_id' => $service->id]);

        $a = $this->postJson('/api/bookings', $payload)->assertCreated();
        $b = $this->postJson('/api/bookings', array_merge($payload, ['phone' => '0839876543']))->assertCreated();
        $this->postJson('/api/bookings', array_merge($payload, ['phone' => '0711111111']))->assertStatus(409);

        $this->assertEqualsCanonicalizing([$first->id, $second->id], [$a->json('stylist.id'), $b->json('stylist.id')]);
    }

    public function test_repeat_customers_are_matched_by_phone_number(): void
    {
        $this->salonHours();
        $service = $this->service(60);
        $this->stylist($service);

        $this->postJson('/api/bookings', $this->bookingPayload(['service_id' => $service->id, 'phone' => '082 123 4567']))->assertCreated();
        $this->postJson('/api/bookings', $this->bookingPayload(['service_id' => $service->id, 'phone' => '082-123-4567', 'start_time' => '13:00']))->assertCreated();

        $this->assertSame(1, Customer::count());
        $this->assertSame(2, Customer::first()->appointments()->count());
    }

    public function test_validation_errors(): void
    {
        $this->salonHours();
        $service = $this->service();

        $this->postJson('/api/bookings', ['service_id' => $service->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['date', 'start_time', 'name', 'phone']);

        $this->postJson('/api/bookings', $this->bookingPayload(['service_id' => $service->id, 'date' => '2020-01-01', 'phone' => 'abc']))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['date', 'phone']);
    }

    public function test_customer_can_look_up_booking_with_reference_and_phone(): void
    {
        $this->salonHours();
        $service = $this->service();
        $this->stylist($service);
        $ref = $this->postJson('/api/bookings', $this->bookingPayload(['service_id' => $service->id]))->json('reference');

        $this->getJson("/api/bookings/{$ref}?phone=0821234567")->assertOk()->assertJsonPath('status', 'pending')
            ->assertJsonMissingPath('customer.phone');
        $this->getJson("/api/bookings/{$ref}?phone=0839999999")->assertNotFound();
    }
}
