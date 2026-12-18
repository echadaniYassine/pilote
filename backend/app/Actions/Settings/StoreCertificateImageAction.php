<?php

namespace App\Actions\Settings;

use App\Services\SettingsService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class StoreCertificateImageAction
{
    public function __construct(private SettingsService $settings) {}

    /** @param 'logo'|'signature' $kind */
    public function execute(string $kind, UploadedFile $file): void
    {
        $key = "{$kind}_path";
        $certificate = $this->settings->get('certificate');

        if (! empty($certificate[$key])) {
            Storage::disk('local')->delete($certificate[$key]);
        }

        $certificate[$key] = $file->store('settings', 'local');
        $this->settings->set('certificate', $certificate);
    }
}
