<?php

namespace App\Providers;

use App\Services\SettingsService;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->scoped(SettingsService::class);
    }

    public function boot(): void
    {
        // Single resources are returned as plain objects (see docs/api.md).
        JsonResource::withoutWrapping();

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by(Str::lower((string) $request->input('email')).'|'.$request->ip());
        });

        RateLimiter::for('password-reset', function (Request $request) {
            return [
                Limit::perMinute(5)->by('reset-ip|'.$request->ip()),
                Limit::perMinute(3)->by('reset-email|'.Str::lower((string) $request->input('email'))),
            ];
        });

        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });

        Gate::define('view-dashboard', fn ($user) => $user->can('dashboard.view'));
        Gate::define('manage-permissions', fn ($user) => $user->can('permissions.manage'));
    }
}
