<?php

namespace App\Http\Controllers;

use App\Http\Requests\Settings\UpdateLicenceTypeRequest;
use App\Http\Resources\LicenceTypeResource;
use App\Models\LicenceType;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class LicenceTypeController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', LicenceType::class);

        return LicenceTypeResource::collection(LicenceType::query()->orderBy('code')->get());
    }

    public function update(UpdateLicenceTypeRequest $request, LicenceType $licenceType): LicenceTypeResource
    {
        $licenceType->update($request->validated());

        return new LicenceTypeResource($licenceType);
    }
}
