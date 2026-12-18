<?php

namespace App\Http\Controllers;

use App\Actions\Tickets\CloseTicketAction;
use App\Actions\Tickets\CreateTicketAction;
use App\Actions\Tickets\ReplyToTicketAction;
use App\Http\Requests\Tickets\ReplyTicketRequest;
use App\Http\Requests\Tickets\StoreTicketRequest;
use App\Http\Resources\TicketResource;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class TicketController extends Controller
{
    private const WITH = ['student.user', 'replies.author.roles'];

    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Ticket::class);

        $tickets = Ticket::query()
            ->with(self::WITH)
            ->visibleTo($request->user())
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
            ->latest('updated_at')->latest('id')
            ->paginate($this->perPage($request))
            ->withQueryString();

        return TicketResource::collection($tickets);
    }

    public function store(StoreTicketRequest $request, CreateTicketAction $action): JsonResponse
    {
        $ticket = $action->execute($request->user()->studentProfile, $request->validated('subject'), $request->validated('message'));

        return (new TicketResource($ticket->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function show(Ticket $ticket): TicketResource
    {
        Gate::authorize('view', $ticket);

        return new TicketResource($ticket->load(self::WITH));
    }

    public function reply(ReplyTicketRequest $request, Ticket $ticket, ReplyToTicketAction $action): TicketResource
    {
        return new TicketResource($action->execute($ticket, $request->user(), $request->validated('message'))->load(self::WITH));
    }

    public function close(Ticket $ticket, CloseTicketAction $action): TicketResource
    {
        Gate::authorize('close', $ticket);

        return new TicketResource($action->execute($ticket)->load(self::WITH));
    }
}
