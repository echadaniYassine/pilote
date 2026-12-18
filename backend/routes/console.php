<?php

use Illuminate\Support\Facades\Schedule;

// Run `php artisan schedule:run` every minute from cron (see README).
Schedule::command('reminders:exams')->dailyAt('08:00');
Schedule::command('reminders:balances')->weeklyOn(1, '09:00');
Schedule::command('reminders:documents')->weeklyOn(1, '09:30');
