<?php

use App\Models\Ticket;
use App\Notifications\TicketAnswered;
use Illuminate\Support\Facades\Notification;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('lets only students open tickets', function (string $role) {
    actingAsRole($role);

    $this->postJson('/api/tickets', ['subject' => 'Exam date', 'message' => 'When is my exam?'])
        ->assertStatus($role === 'student' ? 201 : 403);
})->with('roles');

it('opens a ticket with status open', function () {
    $user = actingAsRole('student');

    $this->postJson('/api/tickets', ['subject' => 'Exam date', 'message' => 'When is my exam?'])
        ->assertCreated()
        ->assertJsonPath('status', 'open')
        ->assertJsonPath('student.id', $user->studentProfile->id)
        ->assertJsonPath('replies', []);
});

it('lists tickets: staff see all, students their own, instructors nothing', function (string $role, int $status, ?int $count) {
    $user = actingAsRole($role);
    Ticket::factory()->count(2)->create();
    if ($role === 'student') {
        Ticket::factory()->for($user->studentProfile)->create();
    }

    $response = $this->getJson('/api/tickets')->assertStatus($status);
    if ($count !== null) {
        $response->assertJsonPath('meta.total', $count);
    }
})->with([['admin', 200, 2], ['secretary', 200, 2], ['instructor', 403, null], ['student', 200, 1]]);

it('shows a ticket to staff and its owner only', function (string $role, bool $own, int $status) {
    $user = actingAsRole($role);
    $ticket = $own ? Ticket::factory()->for($user->studentProfile)->create() : Ticket::factory()->create();

    $this->getJson("/api/tickets/{$ticket->id}")->assertStatus($status);
})->with([
    ['admin', false, 200],
    ['secretary', false, 200],
    ['instructor', false, 403],
    ['student', true, 200],
    ['student', false, 403],
]);

it('lets only tickets.answer reply, which marks the ticket answered', function (string $role) {
    Notification::fake();
    $user = actingAsRole($role);
    $ticket = $role === 'student' ? Ticket::factory()->for($user->studentProfile)->create() : Ticket::factory()->create();

    $response = $this->postJson("/api/tickets/{$ticket->id}/replies", ['message' => 'Next Monday.']);

    if (in_array($role, ['admin', 'secretary'])) {
        $response->assertOk()
            ->assertJsonPath('status', 'answered')
            ->assertJsonPath('replies.0.message', 'Next Monday.')
            ->assertJsonPath('replies.0.author', ['id' => $user->id, 'name' => $user->name, 'role' => $role]);
        Notification::assertSentTo($ticket->student->user, TicketAnswered::class);
    } else {
        $response->assertForbidden();
    }
})->with('roles');

it('closes tickets for the owner or staff, and refuses replies once closed', function () {
    $user = actingAsRole('student');
    $ticket = Ticket::factory()->for($user->studentProfile)->create();
    $other = Ticket::factory()->create();

    $this->postJson("/api/tickets/{$other->id}/close")->assertForbidden();
    $this->postJson("/api/tickets/{$ticket->id}/close")->assertOk()->assertJsonPath('status', 'closed');

    $this->actingAs(userWithRole('secretary'));
    $this->postJson("/api/tickets/{$ticket->id}/replies", ['message' => 'Hi'])->assertStatus(422);
});

it('counts open tickets on the dashboard', function () {
    actingAsRole('admin');
    Ticket::factory()->count(2)->create();
    Ticket::factory()->create(['status' => 'closed']);

    $this->getJson('/api/dashboard')->assertJsonPath('pending.tickets', 2);
});
