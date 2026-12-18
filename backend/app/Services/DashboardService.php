<?php

namespace App\Services;

use App\Models\Document;
use App\Models\Exam;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\Student;
use App\Models\Ticket;

class DashboardService
{
    public function stats(): array
    {
        $weekStart = now()->startOfWeek();
        $weekEnd = now()->endOfWeek();

        return [
            'students_count' => Student::count(),
            'active_students' => Student::where('status', 'active')->count(),
            // verified revenue = valid payments only
            'verified_revenue_cents' => (int) Payment::where('status', 'valid')->sum('amount_cents'),
            'lessons_this_week' => Lesson::whereIn('status', Lesson::BOOKED)->whereBetween('starts_at', [$weekStart, $weekEnd])->count(),
            'pass_rate' => [
                'theory' => $this->passRate('theory'),
                'practical' => $this->passRate('practical'),
                'overall' => $this->passRate(),
            ],
            'pending' => [
                'payments' => Payment::where('status', 'pending')->count(),
                'documents' => Document::where('status', 'pending')->count(),
                'lessons' => Lesson::where('status', 'requested')->count(),
                'tickets' => Ticket::where('status', 'open')->count(),
            ],
        ];
    }

    /** Passed / (passed + failed) as a percentage, or null when no exam has a result yet. */
    private function passRate(?string $type = null): ?float
    {
        $results = Exam::query()
            ->when($type, fn ($q) => $q->where('type', $type))
            ->whereIn('result', ['passed', 'failed'])
            ->selectRaw('result, COUNT(*) as total')
            ->groupBy('result')
            ->pluck('total', 'result');

        $done = (int) ($results['passed'] ?? 0) + (int) ($results['failed'] ?? 0);

        return $done === 0 ? null : round(((int) ($results['passed'] ?? 0)) * 100 / $done, 1);
    }
}
