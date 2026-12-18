<?php

use App\Models\Document;
use App\Models\Exam;
use App\Models\Lesson;
use App\Models\Payment;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('shows the dashboard only with dashboard.view', function (string $role) {
    actingAsRole($role);

    $this->getJson('/api/dashboard')->assertStatus($role === 'admin' ? 200 : 403);
})->with('roles');

it('computes the dashboard figures', function () {
    actingAsRole('admin');
    $student = makeStudent();
    makeStudent(['status' => 'completed']);
    Payment::factory()->for($student)->valid()->create(['amount_cents' => 100000]);
    Payment::factory()->for($student)->create(['amount_cents' => 50000]);
    Payment::factory()->for($student)->rejected()->create(['amount_cents' => 30000]);
    Lesson::factory()->for($student)->at(now()->startOfWeek()->addHours(10))->create(['status' => 'approved']);
    Lesson::factory()->for($student)->at(now()->addWeeks(2))->create(['status' => 'approved']);
    Lesson::factory()->for($student)->create(['status' => 'requested']);
    Document::factory()->for($student)->create();
    Exam::factory()->for($student)->create(['type' => 'theory', 'result' => 'failed', 'attempt' => 1]);
    Exam::factory()->for($student)->create(['type' => 'theory', 'result' => 'passed', 'attempt' => 2]);
    Exam::factory()->for($student)->create(['type' => 'practical', 'result' => 'passed', 'attempt' => 1]);
    Exam::factory()->for($student)->create(['type' => 'practical', 'result' => 'pending', 'attempt' => 2]);

    $this->getJson('/api/dashboard')->assertOk()->assertExactJson([
        'students_count' => 2,
        'active_students' => 1,
        'verified_revenue_cents' => 100000,
        'lessons_this_week' => 1,
        'pass_rate' => ['theory' => 50, 'practical' => 100, 'overall' => 66.7],
        'pending' => ['payments' => 1, 'documents' => 1, 'lessons' => 1, 'tickets' => 0],
    ]);
});

it('returns null pass rates when no exam has a result', function () {
    actingAsRole('admin');

    $this->getJson('/api/dashboard')->assertJsonPath('pass_rate', ['theory' => null, 'practical' => null, 'overall' => null]);
});
