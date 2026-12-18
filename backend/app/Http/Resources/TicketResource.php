<?php

namespace App\Http\Resources;

use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Ticket */
class TicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student' => ['id' => $this->student->id, 'name' => $this->student->user->name],
            'subject' => $this->subject,
            'message' => $this->message,
            'status' => $this->status,
            'replies' => $this->replies->map(fn ($reply) => [
                'id' => $reply->id,
                'author' => $reply->author
                    ? ['id' => $reply->author->id, 'name' => $reply->author->name, 'role' => $reply->author->roleName()]
                    : null,
                'message' => $reply->message,
                'created_at' => $reply->created_at?->toIso8601String(),
            ])->values(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
