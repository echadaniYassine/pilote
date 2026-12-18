<?php

namespace App\Console\Commands;

use App\Actions\Notifications\SendBalanceRemindersAction;
use Illuminate\Console\Command;

class SendBalanceReminders extends Command
{
    protected $signature = 'reminders:balances';

    protected $description = 'Remind active students of their unpaid balance';

    public function handle(SendBalanceRemindersAction $action): int
    {
        $count = $action->execute();
        $this->info("Reminders sent: {$count}");

        return self::SUCCESS;
    }
}
