<?php

namespace App\Notifications;

use App\Models\Payment;

class PaymentRejected extends AppNotification
{
    public function __construct(public Payment $payment) {}

    public function key(): string
    {
        return 'payment_rejected';
    }

    public function params(): array
    {
        return ['amount' => $this->payment->amount_cents, 'reason' => (string) $this->payment->rejection_reason];
    }

    public function link(): string
    {
        return '/payments';
    }
}
