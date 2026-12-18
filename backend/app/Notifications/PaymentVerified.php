<?php

namespace App\Notifications;

use App\Models\Payment;

class PaymentVerified extends AppNotification
{
    public function __construct(public Payment $payment) {}

    public function key(): string
    {
        return 'payment_verified';
    }

    public function params(): array
    {
        return ['amount' => $this->payment->amount_cents];
    }

    public function link(): string
    {
        return '/payments';
    }
}
