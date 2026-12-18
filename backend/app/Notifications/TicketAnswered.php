<?php

namespace App\Notifications;

use App\Models\Ticket;

class TicketAnswered extends AppNotification
{
    public function __construct(public Ticket $ticket) {}

    public function key(): string
    {
        return 'ticket_answered';
    }

    public function params(): array
    {
        return ['subject' => $this->ticket->subject];
    }

    public function link(): string
    {
        return '/support';
    }
}
