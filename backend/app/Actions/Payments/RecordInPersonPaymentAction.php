<?php

namespace App\Actions\Payments;

use App\Models\Payment;
use App\Models\Student;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Support\Facades\DB;

class RecordInPersonPaymentAction
{
    public function __construct(private EnsureBalanceAllows $balance, private AuditLogger $audit) {}

    /** Paid at the desk: saved directly as valid, with the staff member as verifier. */
    public function execute(Student $student, User $verifier, int $amountCents, string $method): Payment
    {
        return DB::transaction(function () use ($student, $verifier, $amountCents, $method) {
            $student = Student::query()->with('licenceType')->lockForUpdate()->findOrFail($student->id);
            $this->balance->execute($student, $amountCents);

            $payment = Payment::create([
                'student_id' => $student->id,
                'amount_cents' => $amountCents,
                'method' => $method,
                'source' => 'in_person',
                'status' => 'valid',
                'verified_by' => $verifier->id,
                'verified_at' => now(),
                'created_by' => $verifier->id,
            ]);

            $this->audit->log('payment.recorded', $payment, null, [
                'student_id' => $student->id, 'amount_cents' => $amountCents, 'method' => $method, 'status' => 'valid',
            ]);

            return $payment;
        });
    }
}
