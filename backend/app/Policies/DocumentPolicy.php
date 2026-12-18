<?php

namespace App\Policies;

use App\Models\Document;
use App\Models\Student;
use App\Models\User;

class DocumentPolicy
{
    public function __construct(private StudentPolicy $students) {}

    /** List the documents of a student file. */
    public function viewAny(User $user, Student $student): bool
    {
        return $this->students->view($user, $student);
    }

    /** Download goes through here: only people who may see the student file. */
    public function view(User $user, Document $document): bool
    {
        return $this->students->view($user, $document->student);
    }

    /** Staff upload for any visible file; a student only for himself (view_own). */
    public function upload(User $user, Student $student): bool
    {
        return $user->can('documents.upload') && $this->students->view($user, $student);
    }

    public function verify(User $user, Document $document): bool
    {
        return $user->can('documents.verify');
    }
}
