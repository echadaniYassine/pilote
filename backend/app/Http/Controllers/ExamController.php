<?php

namespace App\Http\Controllers;

use App\Actions\Exams\RecordExamAction;
use App\Actions\Exams\UpdateExamAction;
use App\Http\Requests\Exams\StoreExamRequest;
use App\Http\Requests\Exams\UpdateExamRequest;
use App\Http\Resources\ExamResource;
use App\Models\Exam;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class ExamController extends Controller
{
    public function index(Request $request, Student $student): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', [Exam::class, $student]);

        $exams = $student->exams()
            ->orderByDesc('date')->orderByDesc('attempt')
            ->paginate($this->perPage($request, 50));

        return ExamResource::collection($exams);
    }

    public function store(StoreExamRequest $request, RecordExamAction $action): JsonResponse
    {
        return (new ExamResource($action->execute($request->validated(), $request->user())))->response()->setStatusCode(201);
    }

    public function update(UpdateExamRequest $request, Exam $exam, UpdateExamAction $action): ExamResource
    {
        return new ExamResource($action->execute($exam, $request->validated(), $request->user()));
    }
}
