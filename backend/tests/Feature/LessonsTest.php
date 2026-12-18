<?php

use App\Models\Lesson;
use App\Models\Student;
use App\Models\Vehicle;
use Carbon\Carbon;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

beforeEach(function () {
    // Monday 4 January 2027, 07:00 (tests run in UTC)
    Carbon::setTestNow(Carbon::parse('2027-01-04 07:00', 'UTC'));
});

afterEach(fn () => Carbon::setTestNow());

function slot(string $time = '10:00', string $day = '2027-01-04'): Carbon
{
    return Carbon::parse("$day $time", 'UTC');
}

function resources(): array
{
    return [userWithRole('instructor'), Vehicle::factory()->create()];
}

it('shows free slots only to students who can request lessons', function (string $role) {
    actingAsRole($role);

    $this->getJson('/api/lessons/free-slots?date=2027-01-04')->assertStatus($role === 'student' ? 200 : 403);
})->with('roles');

it('lists the day slots inside opening hours with availability', function () {
    actingAsRole('student');
    resources();

    $response = $this->getJson('/api/lessons/free-slots?date=2027-01-04')->assertOk()->assertJsonCount(8);
    expect($response->json('0'))->toBe(['starts_at' => '2027-01-04T08:00:00+00:00', 'ends_at' => '2027-01-04T09:00:00+00:00', 'available' => true])
        ->and($response->json('4.starts_at'))->toBe('2027-01-04T14:00:00+00:00');

    // Sunday is closed by default
    $this->getJson('/api/lessons/free-slots?date=2027-01-10')->assertOk()->assertExactJson([]);
});

it('marks a slot unavailable when every instructor or vehicle is booked', function () {
    actingAsRole('student');
    [$instructor, $vehicle] = resources();
    Lesson::factory()->at(slot('10:00'))->create(['status' => 'approved', 'instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id]);

    $slots = collect($this->getJson('/api/lessons/free-slots?date=2027-01-04')->json());
    expect($slots->firstWhere('starts_at', '2027-01-04T10:00:00+00:00')['available'])->toBeFalse()
        ->and($slots->firstWhere('starts_at', '2027-01-04T11:00:00+00:00')['available'])->toBeTrue();
});

it('lets only students request lessons', function (string $role) {
    actingAsRole($role);
    resources();

    $this->postJson('/api/lessons/requests', ['starts_at' => slot()->toIso8601String()])
        ->assertStatus($role === 'student' ? 201 : 403);
})->with('roles');

it('creates a one-hour practice request', function () {
    $user = actingAsRole('student');
    resources();

    $this->postJson('/api/lessons/requests', ['starts_at' => '2027-01-04T10:00:00+00:00', 'note' => 'First lesson'])
        ->assertCreated()
        ->assertJsonPath('status', 'requested')
        ->assertJsonPath('type', 'practice')
        ->assertJsonPath('starts_at', '2027-01-04T10:00:00+00:00')
        ->assertJsonPath('ends_at', '2027-01-04T11:00:00+00:00')
        ->assertJsonPath('student.id', $user->studentProfile->id)
        ->assertJsonPath('instructor', null);
});

it('refuses requests in the past, outside opening hours or on a taken slot', function () {
    $user = actingAsRole('student');
    resources();

    $this->postJson('/api/lessons/requests', ['starts_at' => '2027-01-04T06:00:00+00:00'])->assertStatus(422);
    $this->postJson('/api/lessons/requests', ['starts_at' => '2027-01-04T12:30:00+00:00'])->assertStatus(422)->assertJsonValidationErrors('starts_at');

    $this->postJson('/api/lessons/requests', ['starts_at' => '2027-01-04T10:00:00+00:00'])->assertCreated();
    $this->postJson('/api/lessons/requests', ['starts_at' => '2027-01-04T10:00:00+00:00'])
        ->assertStatus(422)->assertJsonPath('errors.starts_at.0', 'This time slot is not available.');
});

it('approves lesson requests only with lessons.approve', function (string $role) {
    actingAsRole($role);
    [$instructor, $vehicle] = resources();
    $lesson = Lesson::factory()->at(slot())->create();

    $this->postJson("/api/lessons/{$lesson->id}/approve", ['instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id])
        ->assertStatus(in_array($role, ['admin', 'secretary']) ? 200 : 403);
})->with('roles');

it('approves a request with an instructor and a vehicle', function () {
    actingAsRole('secretary');
    [$instructor, $vehicle] = resources();
    $lesson = Lesson::factory()->at(slot())->create();

    $this->postJson("/api/lessons/{$lesson->id}/approve", ['instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id])
        ->assertOk()
        ->assertJsonPath('status', 'approved')
        ->assertJsonPath('instructor.id', $instructor->id)
        ->assertJsonPath('vehicle', ['id' => $vehicle->id, 'name' => $vehicle->name, 'plate' => $vehicle->plate]);

    expect($lesson->student->fresh()->instructor_id)->toBe($instructor->id);
});

it('requires a vehicle for practice lessons', function () {
    actingAsRole('secretary');
    [$instructor] = resources();
    $lesson = Lesson::factory()->at(slot())->create();

    $this->postJson("/api/lessons/{$lesson->id}/approve", ['instructor_id' => $instructor->id])
        ->assertStatus(422)->assertJsonValidationErrors('vehicle_id');
});

it('blocks double booking on approval', function (string $conflict) {
    actingAsRole('secretary');
    [$instructor, $vehicle] = resources();
    $otherInstructor = userWithRole('instructor');
    $otherVehicle = Vehicle::factory()->create();
    $lesson = Lesson::factory()->at(slot('10:00'))->create();

    // an approved lesson 10:30–11:30 overlapping the request
    $existing = match ($conflict) {
        'instructor' => ['instructor_id' => $instructor->id, 'vehicle_id' => $otherVehicle->id],
        'vehicle' => ['instructor_id' => $otherInstructor->id, 'vehicle_id' => $vehicle->id],
        'student' => ['instructor_id' => $otherInstructor->id, 'vehicle_id' => $otherVehicle->id, 'student_id' => $lesson->student_id],
    };
    Lesson::factory()->at(slot('10:30'))->create(['status' => 'approved'] + $existing);

    $this->postJson("/api/lessons/{$lesson->id}/approve", ['instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id])
        ->assertStatus(409)
        ->assertJsonPath('conflicts', [$conflict])
        ->assertJsonStructure(['message', 'conflicts']);

    expect($lesson->fresh()->status)->toBe('requested');
})->with(['instructor', 'vehicle', 'student']);

it('does not count back-to-back lessons as a conflict', function () {
    actingAsRole('secretary');
    [$instructor, $vehicle] = resources();
    Lesson::factory()->at(slot('09:00'))->create(['status' => 'approved', 'instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id]);
    $lesson = Lesson::factory()->at(slot('10:00'))->create();

    $this->postJson("/api/lessons/{$lesson->id}/approve", ['instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id])->assertOk();
});

it('ignores refused and cancelled lessons in the double-booking check', function () {
    actingAsRole('secretary');
    [$instructor, $vehicle] = resources();
    Lesson::factory()->at(slot())->create(['status' => 'cancelled', 'instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id]);
    $lesson = Lesson::factory()->at(slot())->create();

    $this->postJson("/api/lessons/{$lesson->id}/approve", ['instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id])->assertOk();
});

it('blocks double booking when staff create a lesson directly', function () {
    actingAsRole('admin');
    [$instructor, $vehicle] = resources();
    $student = makeStudent();
    $payload = [
        'student_id' => $student->id, 'type' => 'practice',
        'starts_at' => '2027-01-05T09:00:00+00:00', 'ends_at' => '2027-01-05T10:00:00+00:00',
        'instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id,
    ];

    $this->postJson('/api/lessons', $payload)->assertCreated()->assertJsonPath('status', 'approved');
    $this->postJson('/api/lessons', ['student_id' => makeStudent()->id] + $payload)
        ->assertStatus(409)->assertJsonPath('conflicts', ['instructor', 'vehicle']);
});

it('lets only lessons.approve create lessons directly', function (string $role) {
    actingAsRole($role);

    $this->postJson('/api/lessons', [
        'student_id' => makeStudent()->id, 'type' => 'theory',
        'starts_at' => '2027-01-05T09:00:00+00:00', 'ends_at' => '2027-01-05T11:00:00+00:00',
    ])->assertStatus(in_array($role, ['admin', 'secretary']) ? 201 : 403);
})->with('roles');

it('refuses a request with a reason', function () {
    actingAsRole('secretary');
    $lesson = Lesson::factory()->create();

    $this->postJson("/api/lessons/{$lesson->id}/refuse", [])->assertStatus(422)->assertJsonValidationErrors('reason');
    $this->postJson("/api/lessons/{$lesson->id}/refuse", ['reason' => 'No instructor free'])
        ->assertOk()->assertJsonPath('status', 'refused')->assertJsonPath('refusal_reason', 'No instructor free');
    $this->postJson("/api/lessons/{$lesson->id}/refuse", ['reason' => 'again'])->assertStatus(422);
});

it('refuses and completes only with lessons.approve', function (string $role) {
    actingAsRole($role);
    $request = Lesson::factory()->create();
    $approved = Lesson::factory()->create(['status' => 'approved']);
    $allowed = in_array($role, ['admin', 'secretary']);

    $this->postJson("/api/lessons/{$request->id}/refuse", ['reason' => 'x'])->assertStatus($allowed ? 200 : 403);
    $this->postJson("/api/lessons/{$approved->id}/complete")->assertStatus($allowed ? 200 : 403);
})->with('roles');

it('counts completed lessons in the student hours', function () {
    actingAsRole('secretary');
    $student = makeStudent();
    Lesson::factory()->for($student)->completed('theory', 120)->create();
    Lesson::factory()->for($student)->completed('practice', 90)->create();
    $approved = Lesson::factory()->for($student)->create(['status' => 'approved']);

    $this->getJson("/api/students/{$student->id}")->assertJsonPath('hours.theory_done', 2)->assertJsonPath('hours.practice_done', 1.5);

    $this->postJson("/api/lessons/{$approved->id}/complete")->assertOk()->assertJsonPath('status', 'completed');
    $this->getJson("/api/students/{$student->id}")
        ->assertJsonPath('hours', ['theory_done' => 2, 'theory_required' => 20, 'practice_done' => 2.5, 'practice_required' => 20]);
    $this->getJson('/api/students')->assertJsonPath('data.0.hours.practice_done', 2.5);
});

it('lets a student cancel only his own pending request', function () {
    $user = actingAsRole('student');
    $own = Lesson::factory()->for($user->studentProfile)->create();
    $ownApproved = Lesson::factory()->for($user->studentProfile)->create(['status' => 'approved']);
    $other = Lesson::factory()->create();

    $this->postJson("/api/lessons/{$own->id}/cancel")->assertOk()->assertJsonPath('status', 'cancelled');
    $this->postJson("/api/lessons/{$ownApproved->id}/cancel")->assertForbidden();
    $this->postJson("/api/lessons/{$other->id}/cancel")->assertForbidden();
});

it('lets staff with lessons.approve cancel lessons', function (string $role) {
    actingAsRole($role);
    $lesson = Lesson::factory()->create(['status' => 'approved']);

    $this->postJson("/api/lessons/{$lesson->id}/cancel")->assertStatus(in_array($role, ['admin', 'secretary']) ? 200 : 403);
})->with(['admin', 'secretary', 'instructor']);

it('shows the schedule: all for staff, own for instructor and student', function (string $role, int $count) {
    $user = actingAsRole($role);
    Lesson::factory()->count(2)->create();
    if ($role === 'instructor') {
        Lesson::factory()->create(['status' => 'approved', 'instructor_id' => $user->id]);
    }
    if ($role === 'student') {
        Lesson::factory()->for($user->studentProfile)->create();
    }

    $this->getJson('/api/lessons')->assertOk()->assertJsonPath('meta.total', $count);
})->with([['admin', 2], ['secretary', 2], ['instructor', 1], ['student', 1]]);

it('filters the schedule by date range and status', function () {
    actingAsRole('secretary');
    Lesson::factory()->at(slot('09:00', '2027-01-05'))->create(['status' => 'approved']);
    Lesson::factory()->at(slot('09:00', '2027-01-12'))->create();

    $this->getJson('/api/lessons?from=2027-01-04&to=2027-01-10')->assertJsonPath('meta.total', 1);
    $this->getJson('/api/lessons?status=requested')->assertJsonPath('meta.total', 1);
    $this->getJson('/api/lessons?from=2027-01-10&to=2027-01-04')->assertStatus(422);
});
