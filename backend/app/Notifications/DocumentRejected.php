<?php

namespace App\Notifications;

use App\Models\Document;

class DocumentRejected extends AppNotification
{
    public function __construct(public Document $document) {}

    public function key(): string
    {
        return 'document_rejected';
    }

    public function params(): array
    {
        return ['document' => $this->document->type, 'reason' => (string) $this->document->rejection_reason];
    }

    public function link(): string
    {
        return '/documents';
    }
}
