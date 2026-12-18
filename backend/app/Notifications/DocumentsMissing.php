<?php

namespace App\Notifications;

class DocumentsMissing extends AppNotification
{
    /** @param array<int, string> $types */
    public function __construct(public array $types) {}

    public function key(): string
    {
        return 'documents_missing';
    }

    public function params(): array
    {
        return ['documents' => array_values($this->types)];
    }

    public function link(): string
    {
        return '/documents';
    }
}
