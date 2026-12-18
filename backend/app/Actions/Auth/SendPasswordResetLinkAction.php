<?php

namespace App\Actions\Auth;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class SendPasswordResetLinkAction
{
    /** Always succeeds from the caller's point of view (no account enumeration). */
    public function execute(string $email): void
    {
        try {
            Password::broker()->sendResetLink(['email' => $email]);
        } catch (TransportExceptionInterface $e) {
            Log::warning('Password reset email could not be sent', ['error' => $e->getMessage()]);
        }
    }
}
