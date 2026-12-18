<?php

namespace App\Actions\Payments;

use App\Models\Payment;
use App\Services\SettingsService;
use App\Support\Money;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class RenderPaymentReceiptAction
{
    public function __construct(private SettingsService $settings) {}

    /** Printable PDF receipt (French) for a valid payment. */
    public function execute(Payment $payment): Response
    {
        if ($payment->status !== 'valid') {
            throw ValidationException::withMessages(['status' => __('messages.payments.only_valid_printable')]);
        }

        $payment->loadMissing('student.user', 'student.licenceType', 'verifier');

        $pdf = Pdf::loadView('receipts.payment', [
            'payment' => $payment,
            'school' => $this->settings->get('school'),
            'amount' => Money::format($payment->amount_cents),
            'number' => sprintf('R-%s-%05d', $payment->verified_at?->format('Y') ?? now()->format('Y'), $payment->id),
        ])->setPaper('a5', 'portrait');

        return $pdf->download("recu-{$payment->id}.pdf");
    }
}
