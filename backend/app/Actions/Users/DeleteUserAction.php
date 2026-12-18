<?php

namespace App\Actions\Users;

use App\Models\User;
use App\Services\AuditLogger;

class DeleteUserAction
{
    public function __construct(private AuditLogger $audit) {}

    public function execute(User $user): void
    {
        $this->audit->log('user.deleted', $user, ['name' => $user->name, 'email' => $user->email, 'role' => $user->roleName()]);
        $user->delete();
    }
}
