<?php

namespace App\Policies;

use App\Models\Student;
use App\Models\User;

/**
 * "Own record" rules are fixed here; the permissions themselves are editable.
 * view_own: a student sees his own file, an instructor sees the students assigned to him.
 */
class StudentPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('students.view_all') || $user->can('students.view_own');
    }

    public function view(User $user, Student $student): bool
    {
        if ($user->can('students.view_all')) {
            return true;
        }

        return $user->can('students.view_own') && self::owns($user, $student);
    }

    public function create(User $user): bool
    {
        return $user->can('students.create');
    }

    public function update(User $user, Student $student): bool
    {
        return $user->can('students.create');
    }

    /** Certificate: permission plus access to the file (a student only reaches his own). */
    public function certificate(User $user, Student $student): bool
    {
        return $user->can('certificates.generate') && $this->view($user, $student);
    }

    public static function owns(User $user, Student $student): bool
    {
        return $student->user_id === $user->id || $student->instructor_id === $user->id;
    }
}
