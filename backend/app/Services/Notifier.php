<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

/**
 * Sends a notification without breaking the request when the mail server is down:
 * the in-app (database) notification is stored first, a mail failure is only logged.
 */
class Notifier
{
    public function send(?User $user, Notification $notification): void
    {
        if (! $user) {
            return;
        }

        try {
            $user->notify($notification);
        } catch (TransportExceptionInterface $e) {
            Log::warning('Notification email could not be sent', [
                'user_id' => $user->id,
                'notification' => $notification::class,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
