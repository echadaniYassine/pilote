<?php

namespace App\Actions\Notifications;

use App\Models\Student;
use App\Notifications\DocumentsMissing;
use App\Services\Notifier;

class SendDocumentRemindersAction
{
    public function __construct(private Notifier $notifier) {}

    /** Reminds active students whose required documents are missing or rejected. */
    public function execute(): int
    {
        $sent = 0;

        Student::query()->with(['user', 'documents'])->where('status', 'active')
            ->chunkById(100, function ($students) use (&$sent) {
                foreach ($students as $student) {
                    $missing = collect($student->requiredDocumentStatuses())
                        ->whereIn('status', ['missing', 'rejected'])
                        ->pluck('type')->all();

                    if ($missing) {
                        $this->notifier->send($student->user, new DocumentsMissing($missing));
                        $sent++;
                    }
                }
            });

        return $sent;
    }
}
