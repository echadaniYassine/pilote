<?php

namespace App\Actions\Vehicles;

use App\Models\Vehicle;
use Illuminate\Validation\ValidationException;

class DeleteVehicleAction
{
    public function execute(Vehicle $vehicle): void
    {
        $upcoming = $vehicle->lessons()->where('status', 'approved')->where('starts_at', '>', now())->exists();

        if ($upcoming) {
            throw ValidationException::withMessages(['vehicle' => __('messages.vehicles.in_use')]);
        }

        $vehicle->delete();
    }
}
