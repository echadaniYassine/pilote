<?php

namespace App\Actions\Settings;

use App\Services\SettingsService;

class UpdateSettingsAction
{
    public function __construct(private SettingsService $settings) {}

    /** Partial update: only the sections (and keys) that were sent are changed. */
    public function execute(array $data): void
    {
        foreach (['school', 'certificate', 'channels', 'planning'] as $section) {
            if (isset($data[$section])) {
                $this->settings->set($section, array_replace($this->settings->get($section), $data[$section]));
            }
        }

        if (isset($data['required_documents'])) {
            $this->settings->set('required_documents', array_map(fn ($doc) => [
                'type' => $doc['type'],
                'label' => $doc['label'] ?? null,
            ], $data['required_documents']));
        }

        // SMS and WhatsApp need a paid provider: shown as options but always disabled.
        $channels = $this->settings->get('channels');
        if ($channels['sms'] || $channels['whatsapp']) {
            $this->settings->set('channels', ['sms' => false, 'whatsapp' => false] + $channels);
        }
    }
}
