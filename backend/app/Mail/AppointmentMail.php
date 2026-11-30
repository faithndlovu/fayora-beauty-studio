<?php

namespace App\Mail;

use App\Models\Appointment;
use App\Models\Setting;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Booking received / confirmed / rescheduled / cancelled email to the customer. */
class AppointmentMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Appointment $appointment, public string $kind) {}

    public function envelope(): Envelope
    {
        $salon = Setting::get('salon_name', config('app.name'));
        $subject = match ($this->kind) {
            'confirmed' => "Your appointment is confirmed – {$salon}",
            'rescheduled' => "Your appointment has been moved – {$salon}",
            'cancelled' => "Your appointment has been cancelled – {$salon}",
            default => "We received your booking request – {$salon}",
        };

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.appointment', with: [
            'a' => $this->appointment,
            'kind' => $this->kind,
            'salon' => Setting::allValues(),
            'statusUrl' => rtrim(config('salon.frontend_url'), '/').'/booking/'.$this->appointment->reference,
        ]);
    }
}
