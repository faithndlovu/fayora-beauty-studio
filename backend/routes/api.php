<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\Public;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public website API
|--------------------------------------------------------------------------
*/
Route::get('/', fn () => response()->json(['name' => config('app.name'), 'status' => 'ok']));

Route::get('/site', Public\SiteController::class);
Route::get('/categories', [Public\CatalogController::class, 'categories']);
Route::get('/services', [Public\CatalogController::class, 'services']);
Route::get('/services/{service}', [Public\CatalogController::class, 'service']);
Route::get('/stylists', [Public\CatalogController::class, 'stylists']);
Route::get('/availability', Public\AvailabilityController::class);
Route::get('/gallery', Public\GalleryController::class);
Route::get('/reviews', [Public\ReviewController::class, 'index']);
Route::post('/reviews', [Public\ReviewController::class, 'store'])->middleware('throttle:reviews');

Route::post('/bookings', [Public\BookingController::class, 'store'])->middleware('throttle:bookings');
Route::get('/bookings/{reference}', [Public\BookingController::class, 'show']);

/*
|--------------------------------------------------------------------------
| Dashboard authentication (Sanctum bearer tokens)
|--------------------------------------------------------------------------
*/
Route::post('/auth/login', [Admin\AuthController::class, 'login'])->middleware('throttle:login');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [Admin\AuthController::class, 'me']);
    Route::post('/auth/logout', [Admin\AuthController::class, 'logout']);
    Route::post('/auth/logout-all', [Admin\AuthController::class, 'logoutAll']);
    Route::put('/auth/profile', [Admin\AuthController::class, 'updateProfile']);
    Route::put('/auth/password', [Admin\AuthController::class, 'updatePassword']);

    /*
    |----------------------------------------------------------------------
    | Admin dashboard: admin + staff
    |----------------------------------------------------------------------
    */
    Route::prefix('admin')->middleware('role:admin,staff')->group(function () {
        Route::get('/dashboard', Admin\DashboardController::class);

        Route::get('/appointments', [Admin\AppointmentController::class, 'index']);
        Route::post('/appointments', [Admin\AppointmentController::class, 'store']);
        Route::get('/appointments/{appointment}', [Admin\AppointmentController::class, 'show']);
        Route::patch('/appointments/{appointment}/status', [Admin\AppointmentController::class, 'updateStatus']);
        Route::patch('/appointments/{appointment}/reschedule', [Admin\AppointmentController::class, 'reschedule']);
        Route::patch('/appointments/{appointment}/notes', [Admin\AppointmentController::class, 'updateNotes']);

        Route::get('/customers', [Admin\CustomerController::class, 'index']);
        Route::get('/customers/{id}', [Admin\CustomerController::class, 'show'])->whereNumber('id');
        Route::put('/customers/{customer}', [Admin\CustomerController::class, 'update']);

        Route::get('/reviews', [Admin\ReviewController::class, 'index']);
        Route::patch('/reviews/{review}/status', [Admin\ReviewController::class, 'updateStatus']);
        Route::delete('/reviews/{review}', [Admin\ReviewController::class, 'destroy']);

        Route::get('/gallery', [Admin\GalleryController::class, 'index']);
        Route::post('/gallery', [Admin\GalleryController::class, 'store']);
        Route::post('/gallery/{image}', [Admin\GalleryController::class, 'update']); // POST so file uploads work
        Route::delete('/gallery/{image}', [Admin\GalleryController::class, 'destroy']);

        // Read-only lists staff need for filters and forms.
        Route::get('/services', [Admin\CatalogController::class, 'services']);
        Route::get('/categories', [Admin\CatalogController::class, 'categories']);
        Route::get('/stylists', [Admin\StylistController::class, 'index']);
        Route::get('/settings', [Admin\SettingsController::class, 'show']);

        /*
        |------------------------------------------------------------------
        | Admin only
        |------------------------------------------------------------------
        */
        Route::middleware('role:admin')->group(function () {
            Route::post('/services', [Admin\CatalogController::class, 'storeService']);
            Route::put('/services/{service}', [Admin\CatalogController::class, 'updateService']);
            Route::delete('/services/{service}', [Admin\CatalogController::class, 'destroyService']);

            Route::post('/categories', [Admin\CatalogController::class, 'storeCategory']);
            Route::put('/categories/{category}', [Admin\CatalogController::class, 'updateCategory']);
            Route::delete('/categories/{category}', [Admin\CatalogController::class, 'destroyCategory']);

            Route::post('/stylists', [Admin\StylistController::class, 'store']);
            Route::put('/stylists/{stylist}', [Admin\StylistController::class, 'update']);
            Route::post('/stylists/{stylist}/photo', [Admin\StylistController::class, 'uploadPhoto']);
            Route::delete('/stylists/{stylist}', [Admin\StylistController::class, 'destroy']);

            Route::put('/settings', [Admin\SettingsController::class, 'update']);
            Route::put('/settings/hours', [Admin\SettingsController::class, 'updateHours']);

            Route::get('/users', [Admin\UserController::class, 'index']);
            Route::post('/users', [Admin\UserController::class, 'store']);
            Route::put('/users/{user}', [Admin\UserController::class, 'update']);
            Route::delete('/users/{user}', [Admin\UserController::class, 'destroy']);
        });
    });
});
