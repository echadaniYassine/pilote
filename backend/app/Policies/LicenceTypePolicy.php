<?php

namespace App\Policies;

use App\Models\LicenceType;
use App\Models\User;

class LicenceTypePolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function update(User $user, LicenceType $licenceType): bool
    {
        return $user->can('settings.edit');
    }
}
