<?php

namespace App\Actions\Notifications;

use App\Models\Student;
use App\Notifications\BalanceReminder;
use App\Services\Notifier;

class SendBalanceRemindersAction
{
    public function __construct(private Notifier $notifier) {}

    /** Reminds active students who still owe money (valid payments only count). */
    public function execute(): int
    {
        $sent = 0;

        Student::query()->with(['user', 'licenceType'])->withPaid()->where('status', 'active')
            ->chunkById(100, function ($students) use (&$sent) {
                foreach ($students as $student) {
                    $remaining = $student->balance()['remaining_cents'];
                    if ($remaining > 0) {
                        $this->notifier->send($student->user, new BalanceReminder($remaining));
                        $sent++;
                    }
                }
            });

        return $sent;
    }
}
