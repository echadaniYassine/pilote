<?php

namespace App\Actions\Vehicles;

use App\Models\LicenceType;
use App\Models\Vehicle;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class SaveVehicleAction
{
    public function execute(array $data, ?Vehicle $vehicle = null): Vehicle
    {
        $vehicle ??= new Vehicle(['status' => 'active']);

        if (isset($data['licence_type_code'])) {
            $vehicle->licence_type_id = LicenceType::where('code', $data['licence_type_code'])->value('id');
        }
        if (isset($data['plate'])) {
            $data['plate'] = Str::upper($data['plate']);
        }

        $vehicle->fill(Arr::only($data, ['name', 'plate', 'status']))->save();

        return $vehicle;
    }
}
