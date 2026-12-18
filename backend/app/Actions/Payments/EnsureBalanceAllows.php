<?php

namespace App\Actions\Payments;

use App\Models\Student;
use App\Support\Money;
use Illuminate\Validation\ValidationException;

/**
 * Blocks a payment larger than the remaining balance (licence price minus valid payments).
 * Call inside a transaction after locking the student row.
 */
class EnsureBalanceAllows
{
    public function execute(Student $student, int $amountCents): void
    {
        $remaining = $student->remainingCents();

        if ($amountCents > $remaining) {
            throw ValidationException::withMessages([
                'amount_cents' => __('messages.payments.remaining_balance', ['amount' => Money::format($remaining)]),
            ]);
        }
    }
}
