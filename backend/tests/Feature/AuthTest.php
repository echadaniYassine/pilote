<?php

use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Http\Request;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Support\Facades\Hash;

it('logs in with valid credentials and returns the user resource', function () {
    $user = userWithRole('secretary', ['email' => 'sec@example.test', 'password' => Hash::make('secret-pass')]);

    $this->postJson('/api/login', ['email' => 'sec@example.test', 'password' => 'secret-pass'])
        ->assertOk()
        ->assertJsonPath('user.id', $user->id)
        ->assertJsonPath('user.role', 'secretary')
        ->assertJsonPath('user.must_change_password', false)
        ->assertJsonStructure(['user' => ['id', 'name', 'email', 'locale', 'role', 'permissions', 'must_change_password']]);

    $this->assertAuthenticatedAs($user, 'web');
});

it('rejects wrong credentials with a 422 on email', function () {
    userWithRole('admin', ['email' => 'a@example.test']);

    $this->postJson('/api/login', ['email' => 'a@example.test', 'password' => 'nope'])
        ->assertStatus(422)
        ->assertJsonStructure(['message', 'errors' => ['email']]);
});

it('rate limits login to 5 attempts per minute', function () {
    userWithRole('admin', ['email' => 'a@example.test']);

    foreach (range(1, 5) as $i) {
        $this->postJson('/api/login', ['email' => 'a@example.test', 'password' => 'bad'])->assertStatus(422);
    }

    $this->postJson('/api/login', ['email' => 'a@example.test', 'password' => 'bad'])
        ->assertStatus(429)
        ->assertJsonStructure(['message'])
        ->assertJsonMissingPath('errors');
});

it('returns 401 with the json error shape when not signed in', function () {
    $this->getJson('/api/me')
        ->assertUnauthorized()
        ->assertExactJson(['message' => 'You are not signed in.']);
});

it('returns the signed-in user on /me', function () {
    $user = actingAsRole('instructor');

    $this->getJson('/api/me')
        ->assertOk()
        ->assertJsonPath('user.id', $user->id)
        ->assertJsonPath('user.permissions', ['schedule.view_own', 'students.view_own']);
});

it('logs out', function () {
    actingAsRole('admin');

    $this->postJson('/api/logout')->assertOk();
    $this->assertGuest('web');
});

it('changes the password and clears must_change_password', function () {
    $user = userWithRole('student', ['password' => Hash::make('old-password'), 'must_change_password' => true]);
    $this->actingAs($user);

    $this->putJson('/api/me/password', [
        'current_password' => 'old-password',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertOk()->assertJsonPath('user.must_change_password', false);

    expect(Hash::check('new-password-1', $user->fresh()->password))->toBeTrue();
});

it('refuses a password change with a wrong current password', function () {
    $this->actingAs(userWithRole('student'));

    $this->putJson('/api/me/password', [
        'current_password' => 'wrong',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertStatus(422)->assertJsonValidationErrors('current_password');
});

it('updates the saved locale', function () {
    $user = actingAsRole('secretary');

    $this->putJson('/api/me/locale', ['locale' => 'ar'])->assertOk()->assertJsonPath('user.locale', 'ar');
    expect($user->fresh()->locale)->toBe('ar');

    $this->putJson('/api/me/locale', ['locale' => 'de'])->assertStatus(422);
});

it('answers in the language of Accept-Language', function (string $lang, string $message) {
    $this->withHeader('Accept-Language', $lang)
        ->getJson('/api/me')
        ->assertUnauthorized()
        ->assertJsonPath('message', $message)
        ->assertHeader('Content-Language', $lang);
})->with([
    ['en', 'You are not signed in.'],
    ['fr', 'Vous n’êtes pas connecté.'],
    ['ar', 'لم تقم بتسجيل الدخول.'],
]);

it('translates validation messages', function () {
    $this->withHeader('Accept-Language', 'fr')
        ->postJson('/api/login', [])
        ->assertStatus(422)
        ->assertJsonPath('errors.email.0', 'Le champ adresse e-mail est obligatoire.');
});

it('returns a json 404 for unknown api routes', function () {
    $this->getJson('/api/does-not-exist')->assertNotFound()->assertJsonStructure(['message']);
});

it('serves the spa index for non-api paths, and 404 when the build is missing', function () {
    $dir = public_path('spa');
    $index = $dir.'/index.html';
    $existed = is_file($index);

    try {
        if (! $existed) {
            $this->get('/reset-password?token=abc')->assertNotFound();
            @mkdir($dir, 0777, true);
            file_put_contents($index, '<!doctype html><title>Pilote</title>');
        }

        $this->get('/students/12')->assertOk()->assertHeader('Content-Type', 'text/html; charset=UTF-8');
        $this->getJson('/api/nothing-here')->assertNotFound();
    } finally {
        if (! $existed) {
            @unlink($index);
            @rmdir($dir);
        }
    }
});

it('answers a csrf failure with 419 and the json error shape', function () {
    $e = new TokenMismatchException('CSRF token mismatch.');
    $response = app(ExceptionHandler::class)->render(
        Request::create('/api/tickets', 'POST', server: ['HTTP_ACCEPT' => 'application/json']), $e
    );

    expect($response->getStatusCode())->toBe(419)
        ->and(json_decode($response->getContent(), true))->toBe(['message' => 'Your session has expired. Please reload the page.']);
});

it('does not leak model names on 404', function () {
    actingAsRole('admin');

    $this->getJson('/api/students/999999')->assertNotFound()->assertExactJson(['message' => 'Not found.']);
});

it('localizes the generic 403 message', function () {
    actingAsRole('student');

    $this->withHeader('Accept-Language', 'fr')->getJson('/api/users')
        ->assertForbidden()->assertExactJson(['message' => 'Vous n’avez pas le droit de faire cette action.']);
});
