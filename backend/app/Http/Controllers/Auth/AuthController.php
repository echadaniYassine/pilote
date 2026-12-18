<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\ChangePasswordAction;
use App\Actions\Auth\LoginAction;
use App\Actions\Auth\LogoutAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\UpdateLocaleRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    public function login(LoginRequest $request, LoginAction $action): JsonResponse
    {
        $user = $action->execute(
            $request,
            $request->string('email')->lower()->toString(),
            $request->string('password')->toString(),
            $request->boolean('remember'),
        );

        return response()->json(['user' => new UserResource($user)]);
    }

    public function logout(Request $request, LogoutAction $action): JsonResponse
    {
        $action->execute($request);

        return response()->json(['message' => __('messages.auth.logged_out')]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => new UserResource($request->user())]);
    }

    public function updatePassword(ChangePasswordRequest $request, ChangePasswordAction $action): JsonResponse
    {
        $user = $action->execute($request->user(), $request->string('password')->toString());

        return response()->json([
            'message' => __('messages.auth.password_changed'),
            'user' => new UserResource($user),
        ]);
    }

    public function updateLocale(UpdateLocaleRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->update(['locale' => $request->string('locale')->toString()]);

        return response()->json(['user' => new UserResource($user)]);
    }
}
