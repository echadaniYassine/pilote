<?php

namespace App\Notifications;

use App\Services\SettingsService;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * In-app (database) notification, plus an email when the email channel is enabled in settings.
 * SMS and WhatsApp are not implemented (they need a paid provider).
 */
abstract class AppNotification extends Notification
{
    use Queueable;

    /** Stable type, e.g. "payment_verified" (also the translation key). */
    abstract public function key(): string;

    /** Raw parameters (amount in centimes, ISO dates, type codes): translated when rendered. */
    abstract public function params(): array;

    /** Path in the React app. */
    abstract public function link(): string;

    public function via(object $notifiable): array
    {
        $channels = ['database'];

        if (app(SettingsService::class)->get('channels.email', true) && ! empty($notifiable->email)) {
            $channels[] = 'mail';
        }

        return $channels;
    }

    public function databaseType(object $notifiable): string
    {
        return $this->key();
    }

    public function toArray(object $notifiable): array
    {
        return [
            'key' => $this->key(),
            'params' => $this->params(),
            'link' => $this->link(),
        ] + NotificationText::render($this->key(), $this->params());
    }

    public function toMail(object $notifiable): MailMessage
    {
        $text = NotificationText::render($this->key(), $this->params());
        $school = app(SettingsService::class)->schoolName();

        return (new MailMessage)
            ->subject($text['title'])
            ->greeting(__('notifications.greeting', ['name' => $notifiable->name]))
            ->line($text['body'])
            ->action(__('notifications.open'), rtrim(config('app.frontend_url'), '/').$this->link())
            ->line(__('notifications.demo'))
            ->salutation(__('notifications.salutation', ['school' => $school]));
    }
}
