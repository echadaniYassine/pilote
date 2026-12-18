<?php

namespace App\Actions\Payments;

use App\Models\Payment;
use App\Models\Student;
use App\Models\User;
use App\Notifications\PaymentRejected;
use App\Notifications\PaymentVerified;
use App\Services\AuditLogger;
use App\Services\Notifier;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VerifyPaymentAction
{
    public function __construct(private EnsureBalanceAllows $balance, private AuditLogger $audit, private Notifier $notifier) {}

    public function execute(Payment $payment, User $verifier, string $status, ?string $reason = null): Payment
    {
        $payment = DB::transaction(function () use ($payment, $verifier, $status, $reason) {
            $payment = Payment::query()->lockForUpdate()->findOrFail($payment->id);

            if ($payment->status !== 'pending') {
                throw ValidationException::withMessages(['status' => __('messages.payments.only_pending')]);
            }

            if ($status === 'valid') {
                // Lock the student so two verifications cannot both pass the balance check.
                $student = Student::query()->with('licenceType')->lockForUpdate()->findOrFail($payment->student_id);
                $this->balance->execute($student, $payment->amount_cents);
            }

            $payment->update([
                'status' => $status,
                'rejection_reason' => $status === 'rejected' ? $reason : null,
                'verified_by' => $verifier->id,
                'verified_at' => now(),
            ]);

            $this->audit->log(
                $status === 'valid' ? 'payment.verified' : 'payment.rejected',
                $payment,
                ['status' => 'pending'],
                ['status' => $status, 'amount_cents' => $payment->amount_cents, 'rejection_reason' => $payment->rejection_reason],
            );

            return $payment;
        });

        $this->notifier->send(
            $payment->student->user,
            $payment->status === 'valid' ? new PaymentVerified($payment) : new PaymentRejected($payment),
        );

        return $payment;
    }
}
