<?php

namespace App\Policies;

use App\Models\Ticket;
use App\Models\User;

class TicketPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('tickets.answer') || $user->can('tickets.create');
    }

    public function view(User $user, Ticket $ticket): bool
    {
        return $user->can('tickets.answer') || $ticket->isOwnedBy($user);
    }

    /** Only students open tickets, for themselves. */
    public function create(User $user): bool
    {
        return $user->can('tickets.create') && $user->studentProfile !== null;
    }

    public function reply(User $user, Ticket $ticket): bool
    {
        return $user->can('tickets.answer');
    }

    public function close(User $user, Ticket $ticket): bool
    {
        return $user->can('tickets.answer') || $ticket->isOwnedBy($user);
    }
}
