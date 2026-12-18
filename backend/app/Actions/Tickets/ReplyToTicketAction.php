<?php

namespace App\Actions\Tickets;

use App\Models\Ticket;
use App\Models\User;
use App\Notifications\TicketAnswered;
use App\Services\Notifier;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReplyToTicketAction
{
    public function __construct(private Notifier $notifier) {}

    public function execute(Ticket $ticket, User $author, string $message): Ticket
    {
        if ($ticket->status === 'closed') {
            throw ValidationException::withMessages(['message' => __('messages.tickets.closed')]);
        }

        DB::transaction(function () use ($ticket, $author, $message) {
            $ticket->replies()->create(['user_id' => $author->id, 'message' => $message]);
            $ticket->update(['status' => 'answered']);
        });

        $this->notifier->send($ticket->student->user, new TicketAnswered($ticket));

        return $ticket;
    }
}
