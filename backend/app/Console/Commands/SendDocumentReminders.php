<?php

namespace App\Console\Commands;

use App\Actions\Notifications\SendDocumentRemindersAction;
use Illuminate\Console\Command;

class SendDocumentReminders extends Command
{
    protected $signature = 'reminders:documents';

    protected $description = 'Remind active students of missing or rejected documents';

    public function handle(SendDocumentRemindersAction $action): int
    {
        $count = $action->execute();
        $this->info("Reminders sent: {$count}");

        return self::SUCCESS;
    }
}
