<?php

namespace App\Http\Controllers;

use App\Actions\Vehicles\DeleteVehicleAction;
use App\Actions\Vehicles\SaveVehicleAction;
use App\Http\Requests\Vehicles\SaveVehicleRequest;
use App\Http\Resources\VehicleResource;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class VehicleController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Vehicle::class);

        $vehicles = Vehicle::query()
            ->with('licenceType')
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
            ->when($request->query('licence'), fn ($q, $code) => $q->whereHas('licenceType', fn ($l) => $l->where('code', $code)))
            ->orderBy('name')
            ->paginate($this->perPage($request, 50))
            ->withQueryString();

        return VehicleResource::collection($vehicles);
    }

    public function store(SaveVehicleRequest $request, SaveVehicleAction $action): JsonResponse
    {
        $vehicle = $action->execute($request->validated());

        return (new VehicleResource($vehicle->load('licenceType')))->response()->setStatusCode(201);
    }

    public function update(SaveVehicleRequest $request, Vehicle $vehicle, SaveVehicleAction $action): VehicleResource
    {
        return new VehicleResource($action->execute($request->validated(), $vehicle)->load('licenceType'));
    }

    public function destroy(Vehicle $vehicle, DeleteVehicleAction $action): JsonResponse
    {
        Gate::authorize('delete', $vehicle);
        $action->execute($vehicle);

        return response()->json(null, 204);
    }
}
