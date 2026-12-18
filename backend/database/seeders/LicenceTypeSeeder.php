<?php

namespace Database\Seeders;

use App\Models\LicenceType;
use Illuminate\Database\Seeder;

/**
 * The demo school offers A and B only. Hours and prices are demo values,
 * editable in the settings, and are not official figures.
 */
class LicenceTypeSeeder extends Seeder
{
    public function run(): void
    {
        LicenceType::updateOrCreate(['code' => 'A'], [
            'name' => 'Licence A', 'theory_hours' => 20, 'practice_hours' => 15, 'price_cents' => 250000,
        ]);
        LicenceType::updateOrCreate(['code' => 'B'], [
            'name' => 'Licence B', 'theory_hours' => 20, 'practice_hours' => 20, 'price_cents' => 350000,
        ]);
    }
}
