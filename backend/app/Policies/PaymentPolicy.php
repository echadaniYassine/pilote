<?php

namespace App\Policies;

use App\Models\Payment;
use App\Models\User;

class PaymentPolicy
{
    /** Staff with payments.verify/record see all; a student sees his own (filtered in the query). */
    public function viewAny(User $user): bool
    {
        return $user->can('payments.verify') || $user->can('payments.record') || $user->studentProfile !== null;
    }

    /** Receipt file and printable receipt. */
    public function view(User $user, Payment $payment): bool
    {
        if ($user->can('payments.verify') || $user->can('payments.record')) {
            return true;
        }

        return $payment->student->user_id === $user->id;
    }

    /** Online payment with a receipt: only for the student's own file. */
    public function create(User $user): bool
    {
        return $user->can('payments.upload_receipt') && $user->studentProfile !== null;
    }

    public function record(User $user): bool
    {
        return $user->can('payments.record');
    }

    public function verify(User $user, Payment $payment): bool
    {
        return $user->can('payments.verify');
    }
}
