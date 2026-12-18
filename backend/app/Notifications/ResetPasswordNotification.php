<?php

namespace App\Notifications;

use App\Services\SettingsService;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Password reset email; the link opens the React page /reset-password. */
class ResetPasswordNotification extends Notification
{
    public function __construct(public string $token) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function resetUrl(object $notifiable): string
    {
        return rtrim(config('app.frontend_url'), '/').'/reset-password?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->getEmailForPasswordReset(),
        ]);
    }

    public function toMail(object $notifiable): MailMessage
    {
        $expire = config('auth.passwords.'.config('auth.defaults.passwords').'.expire');

        return (new MailMessage)
            ->subject(__('notifications.reset_password.subject'))
            ->greeting(__('notifications.greeting', ['name' => $notifiable->name]))
            ->line(__('notifications.reset_password.line'))
            ->action(__('notifications.reset_password.action'), $this->resetUrl($notifiable))
            ->line(__('notifications.reset_password.expire', ['count' => $expire]))
            ->line(__('notifications.reset_password.ignore'))
            ->salutation(__('notifications.salutation', ['school' => app(SettingsService::class)->schoolName()]));
    }
}
