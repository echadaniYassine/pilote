<?php

namespace App\Http\Controllers;

use App\Actions\Settings\StoreCertificateImageAction;
use App\Actions\Settings\UpdateSettingsAction;
use App\Http\Requests\Settings\UpdateSettingsRequest;
use App\Http\Requests\Settings\UploadCertificateImageRequest;
use App\Http\Resources\SettingsResource;
use App\Models\Setting;
use App\Services\SettingsService;
use Illuminate\Support\Facades\Gate;

class SettingsController extends Controller
{
    public function show(SettingsService $settings): SettingsResource
    {
        Gate::authorize('view', Setting::class);

        return new SettingsResource($settings);
    }

    public function update(UpdateSettingsRequest $request, UpdateSettingsAction $action, SettingsService $settings): SettingsResource
    {
        $action->execute($request->validated());

        return new SettingsResource($settings);
    }

    public function uploadLogo(UploadCertificateImageRequest $request, StoreCertificateImageAction $action, SettingsService $settings): SettingsResource
    {
        $action->execute('logo', $request->file('file'));

        return new SettingsResource($settings);
    }

    public function uploadSignature(UploadCertificateImageRequest $request, StoreCertificateImageAction $action, SettingsService $settings): SettingsResource
    {
        $action->execute('signature', $request->file('file'));

        return new SettingsResource($settings);
    }
}
