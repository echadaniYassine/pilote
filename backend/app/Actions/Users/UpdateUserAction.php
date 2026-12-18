<?php

namespace App\Actions\Users;

use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Support\Facades\DB;

class UpdateUserAction
{
    public function __construct(private AuditLogger $audit) {}

    public function execute(User $user, array $data): User
    {
        return DB::transaction(function () use ($user, $data) {
            $user->fill(collect($data)->only(['name', 'email', 'locale'])->all())->save();

            if (isset($data['role']) && $data['role'] !== $user->roleName()) {
                $old = $user->roleName();
                $user->syncRoles([$data['role']]);
                $this->audit->log('user.role_changed', $user, ['role' => $old], ['role' => $data['role']]);
            }

            return $user->refresh();
        });
    }
}
