<?php

namespace App\Http\Requests\Vehicles;

use App\Models\Vehicle;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveVehicleRequest extends FormRequest
{
    public function authorize(): bool
    {
        $vehicle = $this->route('vehicle');

        return $vehicle
            ? $this->user()->can('update', $vehicle)
            : $this->user()->can('create', Vehicle::class);
    }

    public function rules(): array
    {
        $vehicle = $this->route('vehicle');
        $required = $vehicle ? 'sometimes' : 'required';

        return [
            'name' => [$required, 'string', 'max:100'],
            'plate' => [$required, 'string', 'max:30', Rule::unique('vehicles', 'plate')->ignore($vehicle?->id)],
            'licence_type_code' => [$required, 'string', Rule::exists('licence_types', 'code')],
            'status' => ['sometimes', 'string', Rule::in(Vehicle::STATUSES)],
        ];
    }
}
