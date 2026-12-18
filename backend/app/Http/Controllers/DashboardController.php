<?php

namespace App\Http\Controllers;

use App\Http\Resources\DashboardResource;
use App\Services\DashboardService;
use Illuminate\Support\Facades\Gate;

class DashboardController extends Controller
{
    public function __invoke(DashboardService $dashboard): DashboardResource
    {
        Gate::authorize('view-dashboard');

        return new DashboardResource($dashboard->stats());
    }
}
