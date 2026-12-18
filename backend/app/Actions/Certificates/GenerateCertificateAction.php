<?php

namespace App\Actions\Certificates;

use App\Models\Student;
use App\Services\AuditLogger;
use App\Services\SettingsService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class GenerateCertificateAction
{
    public function __construct(
        private CheckCertificateEligibilityAction $eligibility,
        private SettingsService $settings,
        private AuditLogger $audit,
    ) {}

    /** French PDF "Attestation de fin de formation" (demo document, not official). */
    public function execute(Student $student): Response
    {
        $check = $this->eligibility->execute($student);

        if (! $check['eligible']) {
            throw ValidationException::withMessages(['certificate' => __('messages.certificate.not_eligible')]);
        }

        $certificate = $this->settings->get('certificate');

        $pdf = Pdf::loadView('certificates.attestation', [
            'data' => $check['data'],
            'logo' => $this->imageDataUri($certificate['logo_path'] ?? null),
            'signature' => $this->imageDataUri($certificate['signature_path'] ?? null),
        ])->setPaper('a4', 'landscape');

        $this->audit->log('certificate.generated', $student, null, [
            'student_id' => $student->id,
            'licence' => $check['data']['licence_code'],
            'theory_hours' => $check['data']['theory_hours'],
            'practice_hours' => $check['data']['practice_hours'],
        ]);

        return $pdf->download('attestation-'.$student->id.'.pdf');
    }

    /** Images live on the private disk: embed them as data URIs. */
    private function imageDataUri(?string $path): ?string
    {
        if (! $path || ! Storage::disk('local')->exists($path)) {
            return null;
        }

        $mime = Storage::disk('local')->mimeType($path) ?: 'image/png';

        return 'data:'.$mime.';base64,'.base64_encode(Storage::disk('local')->get($path));
    }
}
