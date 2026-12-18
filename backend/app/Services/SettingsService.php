<?php

namespace App\Services;

use App\Models\Setting;

/**
 * Key/JSON settings with defaults. Values are editable by the admin;
 * nothing here is an official rule.
 */
class SettingsService
{
    private ?array $cache = null;

    public static function defaults(): array
    {
        return [
            'school' => [
                'name' => 'Auto-école (démo)',
                'city' => '',
                'address' => '',
                'phone' => '',
            ],
            // label null = translated default label for known types
            'required_documents' => [
                ['type' => 'id_card', 'label' => null],
                ['type' => 'medical_certificate', 'label' => null],
                ['type' => 'photos', 'label' => null],
            ],
            'certificate' => [
                'school_name' => null,
                'wording' => 'L’auto-école atteste que l’élève nommé ci-dessous a suivi la formation théorique et pratique prévue pour la catégorie indiquée.',
                'stamp_text' => 'Cachet de l’auto-école',
                'logo_path' => null,
                'signature_path' => null,
            ],
            'channels' => [
                'email' => true,
                'sms' => false,
                'whatsapp' => false,
            ],
            'planning' => [
                'opening_hours' => [['08:00', '12:00'], ['14:00', '18:00']],
                'days' => [1, 2, 3, 4, 5, 6],
                'lesson_minutes' => 60,
            ],
        ];
    }

    public function all(): array
    {
        if ($this->cache === null) {
            $stored = Setting::query()->pluck('value', 'key')->all();
            $this->cache = [];
            foreach (self::defaults() as $key => $default) {
                $value = $stored[$key] ?? null;
                $this->cache[$key] = is_array($value) && is_array($default) && ! array_is_list($default)
                    ? array_replace($default, $value)
                    : ($value ?? $default);
            }
        }

        return $this->cache;
    }

    public function get(string $key, mixed $default = null): mixed
    {
        return data_get($this->all(), $key, $default);
    }

    public function set(string $key, mixed $value): void
    {
        Setting::updateOrCreate(['key' => $key], ['value' => $value]);
        $this->cache = null;
    }

    public function schoolName(): string
    {
        return $this->get('school.name') ?: 'Auto-école';
    }

    /** @return array<int, array{type: string, label: string}> */
    public function requiredDocuments(): array
    {
        return array_map(fn (array $doc) => [
            'type' => $doc['type'],
            'label' => ($doc['label'] ?? null) ?: $this->documentLabel($doc['type']),
        ], $this->get('required_documents', []));
    }

    public function documentLabel(string $type): string
    {
        $key = "messages.documents.types.$type";

        return __($key) !== $key ? __($key) : str_replace('_', ' ', ucfirst($type));
    }
}
