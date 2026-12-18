<?php

namespace App\Actions\Students;

use App\Models\Student;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class UpdateStudentAction
{
    public function execute(Student $student, array $data): Student
    {
        return DB::transaction(function () use ($student, $data) {
            if (isset($data['cin'])) {
                $data['cin'] = Str::upper($data['cin']);
            }
            if (isset($data['email'])) {
                $data['email'] = Str::lower($data['email']);
            }

            $student->user->fill(Arr::only($data, ['name', 'email']))->save();
            $student->fill(Arr::only($data, ['cin', 'phone', 'licence_type_id', 'instructor_id', 'status']))->save();

            return $student->refresh();
        });
    }
}
