<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreBookingRequest;
use App\Http\Resources\AppointmentResource;
use App\Models\Appointment;
use App\Services\BookingService;
use App\Support\Phone;
use Illuminate\Http\Request;

class BookingController extends Controller
{
    public function store(StoreBookingRequest $request, BookingService $bookings)
    {
        $appointment = $bookings->book($request->validated());

        return (new AppointmentResource($appointment))->response()->setStatusCode(201);
    }

    /**
     * Customers check their booking status with the reference and their phone number
     * (the phone acts as a simple password so references can't be guessed).
     */
    public function show(Request $request, string $reference)
    {
        $request->validate(['phone' => ['required', 'string']]);

        $appointment = Appointment::with(['customer', 'service.category', 'stylist'])
            ->where('reference', strtoupper($reference))
            ->first();

        $matches = $appointment
            && substr(Phone::normalize($appointment->customer->phone), -9) === substr(Phone::normalize($request->phone), -9);

        abort_unless($matches, 404, 'We could not find a booking with that reference and phone number.');

        return new AppointmentResource($appointment);
    }
}
