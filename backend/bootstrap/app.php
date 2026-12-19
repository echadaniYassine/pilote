<?php

use App\Http\Middleware\SetLocale;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\RecordsNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Session\TokenMismatchException;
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
        // Behind the host's HTTPS proxy (Render, alwaysdata...): trust its forwarded headers.
        $middleware->trustProxies(at: '*');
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
        // Callbacks receive the prepared exception: authorization, missing models and CSRF
        // failures arrive as HTTP exceptions with the original one as "previous".
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! ($request->is('api/*') || $request->expectsJson()) || $e instanceof ValidationException) {
                return null;
            }

            if ($e instanceof AuthenticationException) {
                return response()->json(['message' => __('messages.errors.unauthenticated')], 401);
            }

            if (! $e instanceof HttpExceptionInterface) {
                return config('app.debug') ? null : response()->json(['message' => __('messages.errors.server')], 500);
            }

            $status = $e->getStatusCode();
            $previous = $e->getPrevious();
            $text = $e->getMessage();

            $message = match (true) {
                $e instanceof ThrottleRequestsException => __('messages.errors.throttled'),
                $previous instanceof TokenMismatchException => __('messages.errors.csrf'),
                $previous instanceof ModelNotFoundException, $previous instanceof RecordsNotFoundException => __('messages.errors.not_found'),
                $previous instanceof AuthorizationException => $text !== 'This action is unauthorized.' && $text !== '' ? $text : __('messages.errors.forbidden'),
                $status === 403 && ($text === '' || $text === 'This action is unauthorized.') => __('messages.errors.forbidden'),
                $e instanceof NotFoundHttpException && ($text === '' || str_starts_with($text, 'The route')) => __('messages.errors.not_found'),
                $text !== '' => $text,
                default => __('messages.errors.http', ['status' => $status]),
            };

            return response()->json(['message' => $message], $status, $e->getHeaders());
        });
    })->create();
