<?php

namespace App\Policies;

use App\Models\Exam;
use App\Models\Student;
use App\Models\User;

class ExamPolicy
{
    public function __construct(private StudentPolicy $students) {}

    /** Exam history of a student: whoever may see the student file. */
    public function viewAny(User $user, Student $student): bool
    {
        return $this->students->view($user, $student);
    }

    public function create(User $user): bool
    {
        return $user->can('exams.record');
    }

    public function update(User $user, Exam $exam): bool
    {
        return $user->can('exams.record');
    }
}
