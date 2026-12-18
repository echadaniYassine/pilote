<?php

namespace App\Http\Controllers;

use App\Actions\Students\CreateStudentAction;
use App\Actions\Students\UpdateStudentAction;
use App\Http\Requests\Students\StoreStudentRequest;
use App\Http\Requests\Students\UpdateStudentRequest;
use App\Http\Resources\StudentResource;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class StudentController extends Controller
{
    public const WITH = ['user', 'licenceType', 'instructor', 'documents'];

    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('viewAny', Student::class);

        $students = Student::query()
            ->with(self::WITH)
            ->withPaid()
            ->withHours()
            ->visibleTo($request->user())
            ->search($request->query('q'))
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
            ->when($request->query('licence'), function ($q, $licence) {
                $q->whereHas('licenceType', fn ($l) => is_numeric($licence) ? $l->whereKey($licence) : $l->where('code', $licence));
            })
            ->latest('id')
            ->paginate($this->perPage($request))
            ->withQueryString();

        return StudentResource::collection($students);
    }

    public function store(StoreStudentRequest $request, CreateStudentAction $action): JsonResponse
    {
        [$student, $password] = $action->execute($request->validated());

        return response()->json([
            'student' => new StudentResource($student->load(self::WITH)),
            'temporary_password' => $password,
        ], 201);
    }

    public function show(Student $student): StudentResource
    {
        Gate::authorize('view', $student);

        return new StudentResource($student->load(self::WITH));
    }

    public function update(UpdateStudentRequest $request, Student $student, UpdateStudentAction $action): StudentResource
    {
        return new StudentResource($action->execute($student, $request->validated())->load(self::WITH));
    }

    /** The signed-in student's own file. */
    public function me(Request $request): StudentResource
    {
        $student = $request->user()->studentProfile;
        abort_unless($student, 404, __('messages.students.not_a_student'));

        return $this->show($student);
    }
}
