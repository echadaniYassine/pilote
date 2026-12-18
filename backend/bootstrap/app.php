<?php

use App\Http\Middleware\SetLocale;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Sanctum SPA cookie authentication (same origin).
        $middleware->statefulApi();
        $middleware->appendToGroup('api', SetLocale::class);
        // Set the locale before authentication so 401 messages are translated too.
        $middleware->prependToPriorityList(AuthenticatesRequests::class, SetLocale::class);
        $middleware->redirectGuestsTo(fn (Request $request) => $request->is('api/*') ? null : '/login');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // One JSON error shape for the API: { message, errors? }.
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! ($request->is('api/*') || $request->expectsJson()) || $e instanceof ValidationException) {
                return null;
            }

            $headers = [];

            if ($e instanceof AuthenticationException) {
                [$status, $message] = [401, __('messages.errors.unauthenticated')];
            } elseif ($e instanceof AuthorizationException) {
                $custom = $e->getMessage() !== 'This action is unauthorized.' ? $e->getMessage() : null;
                [$status, $message] = [$e->status() ?? 403, $custom ?: __('messages.errors.forbidden')];
            } elseif ($e instanceof ModelNotFoundException || $e instanceof NotFoundHttpException) {
                [$status, $message] = [404, __('messages.errors.not_found')];
            } elseif ($e instanceof ThrottleRequestsException) {
                [$status, $message, $headers] = [429, __('messages.errors.throttled'), $e->getHeaders()];
            } elseif ($e instanceof HttpExceptionInterface) {
                $status = $e->getStatusCode();
                $message = $e->getMessage() ?: __('messages.errors.http', ['status' => $status]);
                $headers = $e->getHeaders();
                if ($status === 403 && $e->getMessage() === 'This action is unauthorized.') {
                    $message = __('messages.errors.forbidden');
                }
            } elseif (config('app.debug')) {
                return null;
            } else {
                [$status, $message] = [500, __('messages.errors.server')];
            }

            return response()->json(['message' => $message], $status, $headers);
        });
    })->create();
