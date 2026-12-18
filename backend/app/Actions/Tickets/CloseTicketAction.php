<?php

namespace App\Actions\Tickets;

use App\Models\Ticket;

class CloseTicketAction
{
    public function execute(Ticket $ticket): Ticket
    {
        $ticket->update(['status' => 'closed']);

        return $ticket;
    }
}
