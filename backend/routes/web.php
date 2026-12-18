<?php

use App\Http\Controllers\SpaController;
use Illuminate\Support\Facades\Route;

// Everything that is not the API, Sanctum or the health check goes to the React app.
Route::get('/{path?}', SpaController::class)
    ->where('path', '^(?!api(/|$)|sanctum(/|$)|up$|storage(/|$)).*$')
    ->name('spa');
