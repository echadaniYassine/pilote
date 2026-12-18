<?php

namespace App\Notifications;

use App\Services\SettingsService;
use App\Support\Money;
use Carbon\Carbon;

/**
 * Builds the title and body of a notification in the current locale from its key and raw
 * parameters, so stored notifications are shown in the language the user reads them in.
 */
final class NotificationText
{
    /** @return array{title: string, body: string} */
    public static function render(string $key, array $params): array
    {
        $settings = app(SettingsService::class);
        $replace = [];

        foreach ($params as $name => $value) {
            $replace[$name] = match ($name) {
                'amount' => Money::format((int) $value),
                'date' => Carbon::parse($value)->format('d/m/Y'),
                'type' => __("notifications.exam_types.$value"),
                'document' => $settings->documentLabel((string) $value),
                'documents' => implode(', ', array_map(fn ($t) => $settings->documentLabel($t), (array) $value)),
                default => (string) $value,
            };
        }

        return [
            'title' => __("notifications.$key.title", $replace),
            'body' => __("notifications.$key.body", $replace),
        ];
    }
}
