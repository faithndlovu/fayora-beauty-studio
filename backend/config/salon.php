<?php

return [

    // Length of each bookable time slot step in minutes (09:00, 09:30, 10:00 ...).
    'slot_interval' => (int) env('SALON_SLOT_INTERVAL', 30),

    // Customers cannot book a slot that starts sooner than this many minutes from now.
    'minimum_notice_minutes' => (int) env('SALON_MINIMUM_NOTICE', 60),

    // How far ahead customers can book.
    'max_days_ahead' => (int) env('SALON_MAX_DAYS_AHEAD', 60),

    // Appointment statuses that occupy a stylist's time.
    'blocking_statuses' => ['pending', 'confirmed', 'completed'],

    // Used for links in confirmation emails.
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

];
