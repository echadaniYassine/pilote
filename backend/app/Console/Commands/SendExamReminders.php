<?php

namespace App\Console\Commands;

use App\Actions\Notifications\SendExamRemindersAction;
use Illuminate\Console\Command;

class SendExamReminders extends Command
{
    protected $signature = 'reminders:exams';

    protected $description = 'Send a reminder to students whose exam is in 3 days';

    public function handle(SendExamRemindersAction $action): int
    {
        $count = $action->execute();
        $this->info("Reminders sent: {$count}");

        return self::SUCCESS;
    }
}
