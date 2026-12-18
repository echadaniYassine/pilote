<?php

use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\CertificateController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\ExamController;
use App\Http\Controllers\InstructorController;
use App\Http\Controllers\LessonController;
use App\Http\Controllers\LicenceTypeController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PermissionController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\TicketController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\VehicleController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/forgot-password', [PasswordResetController::class, 'sendLink'])->middleware('throttle:password-reset');
Route::post('/reset-password', [PasswordResetController::class, 'reset'])->middleware('throttle:password-reset');

Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
    // Session and profile
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me/password', [AuthController::class, 'updatePassword']);
    Route::put('/me/locale', [AuthController::class, 'updateLocale']);
    Route::get('/me/student', [StudentController::class, 'me']);

    // Users and staff
    Route::apiResource('users', UserController::class)->except('show');
    Route::get('/instructors', [InstructorController::class, 'index']);

    // Students and documents
    Route::apiResource('students', StudentController::class)->except('destroy');
    Route::get('/students/{student}/documents', [DocumentController::class, 'index']);
    Route::post('/students/{student}/documents', [DocumentController::class, 'store']);
    Route::get('/documents/{document}/download', [DocumentController::class, 'download']);
    Route::post('/documents/{document}/verify', [DocumentController::class, 'verify']);

    // Settings and licence types
    Route::get('/settings', [SettingsController::class, 'show']);
    Route::put('/settings', [SettingsController::class, 'update']);
    Route::post('/settings/certificate/logo', [SettingsController::class, 'uploadLogo']);
    Route::post('/settings/certificate/signature', [SettingsController::class, 'uploadSignature']);
    Route::get('/licence-types', [LicenceTypeController::class, 'index']);
    Route::put('/licence-types/{licence_type}', [LicenceTypeController::class, 'update']);

    // Payments
    Route::get('/payments', [PaymentController::class, 'index']);
    Route::post('/payments', [PaymentController::class, 'store']);
    Route::post('/payments/in-person', [PaymentController::class, 'storeInPerson']);
    Route::post('/payments/{payment}/verify', [PaymentController::class, 'verify']);
    Route::get('/payments/{payment}/receipt', [PaymentController::class, 'receipt']);
    Route::get('/payments/{payment}/printable', [PaymentController::class, 'printable']);

    // Vehicles, lessons and planner
    Route::apiResource('vehicles', VehicleController::class)->except('show');
    Route::get('/lessons', [LessonController::class, 'index']);
    Route::get('/lessons/free-slots', [LessonController::class, 'freeSlots']);
    Route::post('/lessons/requests', [LessonController::class, 'request']);
    Route::post('/lessons', [LessonController::class, 'store']);
    Route::post('/lessons/{lesson}/approve', [LessonController::class, 'approve']);
    Route::post('/lessons/{lesson}/refuse', [LessonController::class, 'refuse']);
    Route::post('/lessons/{lesson}/complete', [LessonController::class, 'complete']);
    Route::post('/lessons/{lesson}/cancel', [LessonController::class, 'cancel']);

    // Exams and dashboard
    Route::get('/students/{student}/exams', [ExamController::class, 'index']);
    Route::post('/exams', [ExamController::class, 'store']);
    Route::patch('/exams/{exam}', [ExamController::class, 'update']);
    Route::get('/dashboard', DashboardController::class);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'readAll']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'read']);

    // Certificate
    Route::get('/students/{student}/certificate', [CertificateController::class, 'show']);
    Route::get('/students/{student}/certificate/pdf', [CertificateController::class, 'pdf']);

    // Support
    Route::get('/tickets', [TicketController::class, 'index']);
    Route::post('/tickets', [TicketController::class, 'store']);
    Route::get('/tickets/{ticket}', [TicketController::class, 'show']);
    Route::post('/tickets/{ticket}/replies', [TicketController::class, 'reply']);
    Route::post('/tickets/{ticket}/close', [TicketController::class, 'close']);

    // Permissions and audit
    Route::get('/permissions', [PermissionController::class, 'index']);
    Route::put('/roles/{role}/permissions', [PermissionController::class, 'update']);
    Route::get('/audit-logs', [AuditLogController::class, 'index']);
});
