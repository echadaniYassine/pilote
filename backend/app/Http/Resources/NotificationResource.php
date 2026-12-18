<?php

namespace App\Http\Resources;

use App\Notifications\NotificationText;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Notifications\DatabaseNotification;

/** @mixin DatabaseNotification */
class NotificationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $data = $this->data;
        // Re-render in the reader's current language when the key is known.
        $text = isset($data['key']) ? NotificationText::render($data['key'], $data['params'] ?? []) : [];

        return [
            'id' => $this->id,
            'type' => $data['key'] ?? $this->type,
            'data' => [
                'title' => $text['title'] ?? $data['title'] ?? '',
                'body' => $text['body'] ?? $data['body'] ?? '',
                'link' => $data['link'] ?? null,
            ],
            'read_at' => $this->read_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
