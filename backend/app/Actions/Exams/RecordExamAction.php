<?php

namespace App\Actions\Exams;

use App\Models\Exam;
use App\Models\Student;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class RecordExamAction
{
    /** The attempt number is computed per exam type (1, 2, 3...). */
    public function execute(array $data, User $recorder): Exam
    {
        return DB::transaction(function () use ($data, $recorder) {
            $student = Student::query()->lockForUpdate()->findOrFail($data['student_id']);
            $attempt = (int) $student->exams()->where('type', $data['type'])->max('attempt') + 1;

            return Exam::create([
                'student_id' => $student->id,
                'type' => $data['type'],
                'date' => $data['date'],
                'result' => $data['result'] ?? 'pending',
                'attempt' => $attempt,
                'recorded_by' => $recorder->id,
            ]);
        });
    }
}
