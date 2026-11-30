<?php

namespace Tests\Feature;

use App\Mail\AppointmentMail;
use App\Models\Appointment;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    private function makeBooking(): Appointment
    {
        $this->salonHours();
        $service = $this->service(60, 500);
        $stylist = $this->stylist($service);
        $this->postJson('/api/bookings', [
            'service_id' => $service->id, 'stylist_id' => $stylist->id, 'date' => $this->nextTuesday(),
            'start_time' => '10:00', 'name' => 'Ama Mensah', 'phone' => '0847778899', 'email' => 'ama@example.com',
        ])->assertCreated();

        return Appointment::first();
    }

    public function test_login_returns_a_token_and_bad_credentials_fail(): void
    {
        User::factory()->admin()->create(['email' => 'admin@fayora.co.zw', 'password' => 'Password123!']);

        $this->postJson('/api/auth/login', ['email' => 'admin@fayora.co.zw', 'password' => 'wrong'])->assertStatus(422);
        $token = $this->postJson('/api/auth/login', ['email' => 'admin@fayora.co.zw', 'password' => 'Password123!'])
            ->assertOk()->assertJsonPath('user.role', 'admin')->json('token');

        $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonPath('user.email', 'admin@fayora.co.zw');
    }

    public function test_dashboard_requires_authentication(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
        $this->getJson('/api/admin/appointments')->assertUnauthorized();
    }

    public function test_staff_can_manage_appointments_but_not_services_or_settings(): void
    {
        $this->actingAsStaff();
        $this->getJson('/api/admin/appointments')->assertOk();
        $this->getJson('/api/admin/dashboard')->assertOk();
        $this->postJson('/api/admin/services', [])->assertForbidden();
        $this->putJson('/api/admin/settings', [])->assertForbidden();
        $this->getJson('/api/admin/users')->assertForbidden();
    }

    public function test_confirming_an_appointment_emails_the_customer_and_gives_a_whatsapp_link(): void
    {
        Mail::fake();
        $appointment = $this->makeBooking();
        $this->actingAsStaff();

        $this->patchJson("/api/admin/appointments/{$appointment->id}/status", ['status' => 'confirmed'])
            ->assertOk()
            ->assertJsonPath('status', 'confirmed')
            ->assertJsonPath('allowed_transitions', ['completed', 'cancelled']);

        Mail::assertSent(AppointmentMail::class, fn ($m) => $m->kind === 'confirmed' && $m->hasTo('ama@example.com'));
        $url = $this->getJson("/api/admin/appointments/{$appointment->id}")->json('whatsapp_url');
        $this->assertStringStartsWith('https://wa.me/263847778899?text=', $url);
    }

    public function test_invalid_status_transitions_are_rejected(): void
    {
        $appointment = $this->makeBooking();
        $this->actingAsStaff();

        // Can't complete a future appointment, and a cancelled one can't be confirmed.
        $this->patchJson("/api/admin/appointments/{$appointment->id}/status", ['status' => 'completed'])->assertStatus(422);
        $this->patchJson("/api/admin/appointments/{$appointment->id}/status", ['status' => 'cancelled', 'reason' => 'Client sick'])->assertOk();
        $this->patchJson("/api/admin/appointments/{$appointment->id}/status", ['status' => 'confirmed'])->assertStatus(422);
    }

    public function test_reschedule_checks_availability(): void
    {
        $appointment = $this->makeBooking();
        $this->actingAsStaff();

        $this->patchJson("/api/admin/appointments/{$appointment->id}/reschedule", ['date' => $this->nextTuesday(), 'start_time' => '10:30'])
            ->assertOk()->assertJsonPath('start_time', '10:30')->assertJsonPath('end_time', '11:30');

        // Outside opening hours
        $this->patchJson("/api/admin/appointments/{$appointment->id}/reschedule", ['date' => $this->nextTuesday(), 'start_time' => '16:30'])
            ->assertStatus(409);
    }

    public function test_reviews_need_approval_before_they_are_public(): void
    {
        $this->postJson('/api/reviews', ['name' => 'Tumi', 'rating' => 5, 'comment' => 'Absolutely loved my braids!'])->assertCreated();
        $this->getJson('/api/reviews')->assertOk()->assertJsonCount(0, 'data');

        $this->actingAsStaff();
        $review = Review::first();
        $this->patchJson("/api/admin/reviews/{$review->id}/status", ['status' => 'approved'])->assertOk();

        $this->getJson('/api/reviews')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('summary.average', fn ($avg) => (float) $avg === 5.0);
    }

    public function test_admin_can_create_a_service_and_dashboard_reports_revenue(): void
    {
        $appointment = $this->makeBooking();
        $appointment->forceFill(['status' => 'completed', 'date' => now()->toDateString(), 'start_time' => '00:00:00', 'end_time' => '01:00:00'])->save();
        $this->actingAsAdmin();

        $categoryId = $appointment->service->category_id;
        $this->postJson('/api/admin/services', [
            'category_id' => $categoryId, 'name' => 'Lash Lift', 'price' => 400, 'duration_minutes' => 45, 'is_active' => true,
        ])->assertCreated()->assertJsonPath('slug', 'lash-lift');

        $this->getJson('/api/admin/dashboard')->assertOk()
            ->assertJsonPath('appointments.completed', 1)
            ->assertJsonPath('revenue.this_month', fn ($total) => (float) $total === 500.0)
            ->assertJsonPath('popular_services.0.bookings', 1);
    }

    public function test_staff_can_add_a_phone_booking_that_is_confirmed_immediately(): void
    {
        $this->salonHours();
        $service = $this->service(60);
        $this->stylist($service);
        $this->actingAsStaff();

        $this->postJson('/api/admin/appointments', [
            'service_id' => $service->id, 'date' => $this->nextTuesday(), 'start_time' => '14:00',
            'name' => 'Walk In', 'phone' => '0712345678',
        ])->assertCreated()->assertJsonPath('status', 'confirmed');
    }

    private function loginToken(string $email, string $password = 'Password123!'): string
    {
        return $this->postJson('/api/auth/login', ['email' => $email, 'password' => $password])->assertOk()->json('token');
    }

    public function test_staff_can_update_their_own_profile(): void
    {
        User::factory()->create(['email' => 'taken@fayora.co.zw']);
        $staff = User::factory()->create(['name' => 'Front Desk', 'email' => 'staff@fayora.co.zw', 'password' => 'Password123!', 'role' => 'staff']);
        $token = $this->loginToken('staff@fayora.co.zw');

        $this->withToken($token)->putJson('/api/auth/profile', ['name' => 'Rudo', 'email' => 'taken@fayora.co.zw'])
            ->assertStatus(422)->assertJsonValidationErrors('email');

        $this->withToken($token)->putJson('/api/auth/profile', ['name' => 'Rudo Moyo', 'email' => 'rudo@fayora.co.zw'])
            ->assertOk()->assertJsonPath('user.name', 'Rudo Moyo')->assertJsonPath('user.email', 'rudo@fayora.co.zw')->assertJsonPath('user.role', 'staff');

        $this->assertDatabaseHas('users', ['id' => $staff->id, 'email' => 'rudo@fayora.co.zw', 'role' => 'staff']);
    }

    public function test_changing_password_signs_out_other_devices(): void
    {
        $user = User::factory()->create(['email' => 'staff@fayora.co.zw', 'password' => 'Password123!', 'role' => 'staff']);
        $laptop = $this->loginToken('staff@fayora.co.zw');
        $this->loginToken('staff@fayora.co.zw'); // a second device

        $this->withToken($laptop)->putJson('/api/auth/password', ['current_password' => 'wrong', 'password' => 'NewPassword1!', 'password_confirmation' => 'NewPassword1!'])
            ->assertStatus(422)->assertJsonValidationErrors('current_password');

        $this->withToken($laptop)->putJson('/api/auth/password', ['current_password' => 'Password123!', 'password' => 'NewPassword1!', 'password_confirmation' => 'NewPassword1!'])
            ->assertOk();

        $this->assertSame(1, $user->tokens()->count(), 'only the current session should remain');
        $this->postJson('/api/auth/login', ['email' => 'staff@fayora.co.zw', 'password' => 'NewPassword1!'])->assertOk();
    }

    public function test_sign_out_and_sign_out_everywhere_revoke_tokens(): void
    {
        $user = User::factory()->create(['email' => 'admin@fayora.co.zw', 'password' => 'Password123!', 'role' => 'admin']);
        $one = $this->loginToken('admin@fayora.co.zw');
        $this->loginToken('admin@fayora.co.zw');
        $three = $this->loginToken('admin@fayora.co.zw');

        $this->withToken($one)->postJson('/api/auth/logout')->assertOk();
        $this->assertSame(2, $user->tokens()->count());

        $this->withToken($three)->postJson('/api/auth/logout-all')->assertOk();
        $this->assertSame(0, $user->tokens()->count());
    }
}
