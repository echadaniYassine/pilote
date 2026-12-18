<?php

namespace App\Actions\Students;

use App\Actions\Users\CreateUserAction;
use App\Models\Student;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CreateStudentAction
{
    public function __construct(private CreateUserAction $createUser) {}

    /**
     * Creates the student account (must change password at first login) and the student file.
     *
     * @return array{0: Student, 1: string}
     */
    public function execute(array $data): array
    {
        return DB::transaction(function () use ($data) {
            [$user, $password] = $this->createUser->execute($data, 'student');

            $student = Student::create([
                'user_id' => $user->id,
                'cin' => Str::upper($data['cin']),
                'phone' => $data['phone'] ?? null,
                'licence_type_id' => $data['licence_type_id'],
                'instructor_id' => $data['instructor_id'] ?? null,
                'status' => 'active',
            ]);

            return [$student, $password];
        });
    }
}
