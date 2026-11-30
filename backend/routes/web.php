<?php

use Illuminate\Support\Facades\Route;

// This project is API-only; the React frontend lives in /frontend.
Route::get('/', fn () => response()->json([
    'name' => config('app.name'),
    'message' => 'FAYORA Beauty Studio API. See /api for endpoints.',
]));
