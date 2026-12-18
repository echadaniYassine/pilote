<?php

namespace App\Http\Controllers;

use App\Actions\Lessons\ApproveLessonAction;
use App\Actions\Lessons\CancelLessonAction;
use App\Actions\Lessons\CompleteLessonAction;
use App\Actions\Lessons\CreateLessonAction;
use App\Actions\Lessons\RefuseLessonAction;
use App\Actions\Lessons\RequestLessonAction;
use App\Http\Requests\Lessons\ApproveLessonRequest;
use App\Http\Requests\Lessons\FreeSlotsRequest;
use App\Http\Requests\Lessons\ListLessonsRequest;
use App\Http\Requests\Lessons\RefuseLessonRequest;
use App\Http\Requests\Lessons\RequestLessonRequest;
use App\Http\Requests\Lessons\StoreLessonRequest;
use App\Http\Resources\LessonResource;
use App\Models\Lesson;
use App\Services\LessonScheduler;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class LessonController extends Controller
{
    private const WITH = ['student.user', 'instructor', 'vehicle'];

    public function index(ListLessonsRequest $request): AnonymousResourceCollection
    {
        $tz = config('app.timezone');

        $lessons = Lesson::query()
            ->with(self::WITH)
            ->visibleTo($request->user())
            ->when($request->validated('from'), fn ($q, $from) => $q->where('starts_at', '>=', CarbonImmutable::parse($from, $tz)->setTimezone($tz)))
            ->when($request->validated('to'), fn ($q, $to) => $q->where('starts_at', '<=', CarbonImmutable::parse($to, $tz)->setTimezone($tz)->endOfDay()))
            ->when($request->validated('status'), fn ($q, $status) => $q->where('status', $status))
            ->when($request->validated('student_id'), fn ($q, $id) => $q->where('student_id', $id))
            ->when($request->validated('instructor_id'), fn ($q, $id) => $q->where('instructor_id', $id))
            ->orderBy('starts_at')
            ->paginate($this->perPage($request, 50))
            ->withQueryString();

        return LessonResource::collection($lessons);
    }

    public function freeSlots(FreeSlotsRequest $request, LessonScheduler $scheduler): JsonResponse
    {
        $date = CarbonImmutable::createFromFormat('Y-m-d', $request->validated('date'), config('app.timezone'));

        return response()->json($scheduler->freeSlots($request->user()->studentProfile, $date));
    }

    public function request(RequestLessonRequest $request, RequestLessonAction $action): JsonResponse
    {
        $startsAt = CarbonImmutable::parse($request->validated('starts_at'))->setTimezone(config('app.timezone'));
        $lesson = $action->execute($request->user()->studentProfile, $startsAt, $request->validated('note'));

        return (new LessonResource($lesson->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function store(StoreLessonRequest $request, CreateLessonAction $action): JsonResponse
    {
        $lesson = $action->execute($request->validated(), $request->user());

        return (new LessonResource($lesson->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function approve(ApproveLessonRequest $request, Lesson $lesson, ApproveLessonAction $action): LessonResource
    {
        $lesson = $action->execute($lesson, $request->user(), $request->validated('instructor_id'), $request->validated('vehicle_id'));

        return new LessonResource($lesson->load(self::WITH));
    }

    public function refuse(RefuseLessonRequest $request, Lesson $lesson, RefuseLessonAction $action): LessonResource
    {
        $lesson = $action->execute($lesson, $request->user(), $request->validated('reason'));

        return new LessonResource($lesson->load(self::WITH));
    }

    public function complete(Lesson $lesson, CompleteLessonAction $action): LessonResource
    {
        Gate::authorize('complete', $lesson);

        return new LessonResource($action->execute($lesson)->load(self::WITH));
    }

    public function cancel(Lesson $lesson, CancelLessonAction $action): LessonResource
    {
        Gate::authorize('cancel', $lesson);

        return new LessonResource($action->execute($lesson)->load(self::WITH));
    }
}
