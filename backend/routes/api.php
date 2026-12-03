<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AdminReservationController;
use App\Http\Controllers\Api\BusinessSettingsController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\RestaurantTableController;
use App\Http\Controllers\Api\SavedCardController;
use Illuminate\Support\Facades\Route;

Route::post('/clientes', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/mesas', [RestaurantTableController::class, 'index']);
Route::get('/menu', [MenuItemController::class, 'index']);
Route::get('/horarios', [BusinessSettingsController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/cliente', [AuthController::class, 'current']);
    Route::put('/cliente', [ProfileController::class, 'update']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/reservas', [ReservationController::class, 'index']);
    Route::post('/reservas', [ReservationController::class, 'store']);
    Route::get('/tarjetas', [SavedCardController::class, 'index']);
    Route::post('/tarjetas', [SavedCardController::class, 'store']);
    Route::delete('/tarjetas/{savedCard}', [SavedCardController::class, 'destroy']);

    Route::middleware('admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminController::class, 'dashboard']);
        Route::get('/clientes', [AdminController::class, 'clients']);
        Route::post('/clientes', [AdminController::class, 'storeClient']);
        Route::put('/clientes/{user}', [AdminController::class, 'updateClient']);
        Route::delete('/clientes/{user}', [AdminController::class, 'destroyClient']);
        Route::get('/reservas', [AdminReservationController::class, 'index']);
        Route::post('/reservas', [AdminReservationController::class, 'store']);
        Route::put('/reservas/{reservation}', [AdminReservationController::class, 'update']);
        Route::get('/mesas', [RestaurantTableController::class, 'adminIndex']);
        Route::post('/mesas', [RestaurantTableController::class, 'store']);
        Route::put('/mesas/{restaurantTable}', [RestaurantTableController::class, 'update']);
        Route::get('/menu', [MenuItemController::class, 'adminIndex']);
        Route::post('/menu', [MenuItemController::class, 'store']);
        Route::put('/menu/{menuItem}', [MenuItemController::class, 'update']);
        Route::delete('/menu/{menuItem}', [MenuItemController::class, 'destroy']);
        Route::put('/horarios', [BusinessSettingsController::class, 'update']);
    });
});
