<?php

namespace App\Notifications;

class BalanceReminder extends AppNotification
{
    public function __construct(public int $remainingCents) {}

    public function key(): string
    {
        return 'balance_reminder';
    }

    public function params(): array
    {
        return ['amount' => $this->remainingCents];
    }

    public function link(): string
    {
        return '/payments';
    }
}
