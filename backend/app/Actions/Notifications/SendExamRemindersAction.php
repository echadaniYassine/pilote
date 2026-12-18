<?php

namespace App\Actions\Notifications;

use App\Models\Exam;
use App\Notifications\ExamReminder;
use App\Services\Notifier;

class SendExamRemindersAction
{
    public function __construct(private Notifier $notifier) {}

    /** Reminds students whose exam is in $days days. Returns how many were sent. */
    public function execute(int $days = 3): int
    {
        $exams = Exam::query()
            ->with('student.user')
            ->where('result', 'pending')
            ->whereDate('date', now()->addDays($days)->toDateString())
            ->get();

        $exams->each(fn (Exam $exam) => $this->notifier->send($exam->student->user, new ExamReminder($exam)));

        return $exams->count();
    }
}
