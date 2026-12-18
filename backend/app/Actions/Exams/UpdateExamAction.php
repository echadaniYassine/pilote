<?php

namespace App\Actions\Exams;

use App\Models\Exam;
use App\Models\User;

class UpdateExamAction
{
    public function execute(Exam $exam, array $data, User $recorder): Exam
    {
        $exam->fill($data + ['recorded_by' => $recorder->id])->save();

        return $exam;
    }
}
