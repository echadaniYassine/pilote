<?php

use App\Models\Exam;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('records exams only with exams.record', function (string $role) {
    actingAsRole($role);
    $student = makeStudent();

    $this->postJson('/api/exams', ['student_id' => $student->id, 'type' => 'theory', 'date' => '2027-01-11', 'result' => 'pending'])
        ->assertStatus(in_array($role, ['admin', 'secretary']) ? 201 : 403);
})->with('roles');

it('computes the attempt number per exam type', function () {
    actingAsRole('secretary');
    $student = makeStudent();

    $this->postJson('/api/exams', ['student_id' => $student->id, 'type' => 'theory', 'date' => '2027-01-11', 'result' => 'failed'])
        ->assertCreated()->assertExactJson(['id' => Exam::first()->id, 'student_id' => $student->id, 'type' => 'theory', 'date' => '2027-01-11', 'result' => 'failed', 'attempt' => 1]);
    $this->postJson('/api/exams', ['student_id' => $student->id, 'type' => 'theory', 'date' => '2027-01-25'])
        ->assertCreated()->assertJsonPath('attempt', 2)->assertJsonPath('result', 'pending');
    $this->postJson('/api/exams', ['student_id' => $student->id, 'type' => 'practical', 'date' => '2027-02-01'])
        ->assertCreated()->assertJsonPath('attempt', 1);
});

it('updates exam results only with exams.record', function (string $role) {
    actingAsRole($role);
    $exam = Exam::factory()->create();

    $this->patchJson("/api/exams/{$exam->id}", ['result' => 'passed'])->assertStatus(in_array($role, ['admin', 'secretary']) ? 200 : 403);
})->with('roles');

it('shows the exam history to people who can see the student', function (string $role, bool $own, int $status) {
    $user = actingAsRole($role);
    $student = match (true) {
        $own && $role === 'student' => $user->studentProfile,
        $own && $role === 'instructor' => makeStudent(['instructor_id' => $user->id]),
        default => makeStudent(),
    };
    Exam::factory()->for($student)->create();

    $response = $this->getJson("/api/students/{$student->id}/exams")->assertStatus($status);
    if ($status === 200) {
        $response->assertJsonCount(1, 'data');
    }
})->with([
    ['admin', false, 200],
    ['secretary', false, 200],
    ['instructor', true, 200],
    ['instructor', false, 403],
    ['student', true, 200],
    ['student', false, 403],
]);
