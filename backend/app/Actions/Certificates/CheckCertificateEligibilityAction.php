<?php

namespace App\Actions\Certificates;

use App\Models\Student;
use App\Services\SettingsService;
use Carbon\Carbon;

class CheckCertificateEligibilityAction
{
    public function __construct(private SettingsService $settings) {}

    /**
     * Eligible when theory and practice hours done reach the required hours of the licence
     * type and the file is complete (every required document verified).
     *
     * @return array{eligible: bool, missing: array<int, string>, data: array}
     */
    public function execute(Student $student): array
    {
        $student->loadMissing('user', 'licenceType', 'documents');
        $hours = $student->hours();

        $missing = [];
        if ($hours['theory_done'] < $hours['theory_required']) {
            $missing[] = 'theory_hours';
        }
        if ($hours['practice_done'] < $hours['practice_required']) {
            $missing[] = 'practice_hours';
        }
        if (! $student->isFileComplete()) {
            $missing[] = 'file_incomplete';
        }

        $completed = $student->lessons()->where('status', 'completed');
        $first = $completed->clone()->min('starts_at');
        $last = $completed->clone()->max('ends_at');
        $certificate = $this->settings->get('certificate');

        return [
            'eligible' => $missing === [],
            'missing' => $missing,
            'data' => [
                'student_name' => $student->user->name,
                'cin' => $student->cin,
                'licence_code' => $student->licenceType?->code,
                'licence_name' => $student->licenceType?->name,
                'training_start' => $first ? Carbon::parse($first)->toDateString() : $student->created_at?->toDateString(),
                'training_end' => $last ? Carbon::parse($last)->toDateString() : null,
                'theory_hours' => $hours['theory_done'],
                'practice_hours' => $hours['practice_done'],
                'school_name' => $certificate['school_name'] ?: $this->settings->schoolName(),
                'school_city' => $this->settings->get('school.city'),
                'wording' => $certificate['wording'],
                'stamp_text' => $certificate['stamp_text'],
                'issued_at' => now()->toDateString(),
            ],
        ];
    }
}
