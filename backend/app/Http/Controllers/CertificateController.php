<?php

namespace App\Http\Controllers;

use App\Actions\Certificates\CheckCertificateEligibilityAction;
use App\Actions\Certificates\GenerateCertificateAction;
use App\Http\Resources\CertificateResource;
use App\Models\Student;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class CertificateController extends Controller
{
    public function show(Student $student, CheckCertificateEligibilityAction $action): CertificateResource
    {
        Gate::authorize('certificate', $student);

        return new CertificateResource($action->execute($student));
    }

    public function pdf(Student $student, GenerateCertificateAction $action): Response
    {
        Gate::authorize('certificate', $student);

        return $action->execute($student);
    }
}
