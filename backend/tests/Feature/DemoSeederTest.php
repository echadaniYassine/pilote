<?php

use App\Models\Lesson;
use App\Models\Payment;
use App\Models\Student;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

it('seeds the invented demo school without any double booking', function () {
    Storage::fake('local');
    Notification::fake();

    $this->seed(DatabaseSeeder::class);

    expect(User::where('email', 'admin@demo.pilote')->first()->hasRole('admin'))->toBeTrue()
        ->and(User::where('email', 'secretary@demo.pilote')->first()->hasRole('secretary'))->toBeTrue()
        ->and(User::role('instructor')->count())->toBe(2)
        ->and(Student::count())->toBe(12)
        ->and(Student::whereHas('user', fn ($q) => $q->where('email', 'student@demo.pilote'))->first()->user->name)->toBe('Salma Bennani');

    foreach (['pending', 'valid', 'rejected'] as $status) {
        expect(Payment::where('status', $status)->exists())->toBeTrue();
    }

    $booked = Lesson::whereIn('status', Lesson::BOOKED)->get();
    $conflicts = $booked->filter(fn ($a) => $booked->contains(fn ($b) => $a->id < $b->id
        && $a->starts_at < $b->ends_at && $a->ends_at > $b->starts_at
        && ($a->student_id === $b->student_id
            || ($a->instructor_id && $a->instructor_id === $b->instructor_id)
            || ($a->vehicle_id && $a->vehicle_id === $b->vehicle_id))));
    expect($conflicts)->toBeEmpty();

    // receipts and documents point to real placeholder files on the private disk
    Payment::whereNotNull('receipt_path')->get()->each(fn ($p) => Storage::disk('local')->assertExists($p->receipt_path));
});

it('lets the demo student sign in with the demo password', function () {
    Storage::fake('local');
    $this->seed(DatabaseSeeder::class);

    $this->postJson('/api/login', ['email' => 'student@demo.pilote', 'password' => 'password'])
        ->assertOk()->assertJsonPath('user.role', 'student');
    $this->getJson('/api/me/student')->assertOk()->assertJsonPath('cin', 'AB123456');
});
