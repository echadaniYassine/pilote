<?php

namespace App\Policies;

use App\Models\Lesson;
use App\Models\User;

class LessonPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('schedule.view_all') || $user->can('schedule.view_own');
    }

    /** Ask for a slot (and see free slots): students with lessons.request, for themselves. */
    public function request(User $user): bool
    {
        return $user->can('lessons.request') && $user->studentProfile !== null;
    }

    public function create(User $user): bool
    {
        return $user->can('lessons.approve');
    }

    public function approve(User $user, Lesson $lesson): bool
    {
        return $user->can('lessons.approve');
    }

    public function complete(User $user, Lesson $lesson): bool
    {
        return $user->can('lessons.approve');
    }

    /** Staff can cancel; a student can cancel his own lesson while it is still a request. */
    public function cancel(User $user, Lesson $lesson): bool
    {
        if ($user->can('lessons.approve')) {
            return true;
        }

        return $lesson->status === 'requested' && $lesson->student->user_id === $user->id;
    }
}
