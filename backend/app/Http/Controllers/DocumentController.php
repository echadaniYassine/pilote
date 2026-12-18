<?php

namespace App\Http\Controllers;

use App\Actions\Documents\StoreDocumentAction;
use App\Actions\Documents\VerifyDocumentAction;
use App\Http\Requests\Documents\StoreDocumentRequest;
use App\Http\Requests\Documents\VerifyDocumentRequest;
use App\Http\Resources\DocumentResource;
use App\Models\Document;
use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentController extends Controller
{
    public function index(Student $student): JsonResponse
    {
        Gate::authorize('viewAny', [Document::class, $student]);

        $documents = $student->documents()->with('verifier')->latest('id')->get();
        $student->setRelation('documents', $documents);

        return response()->json([
            'data' => DocumentResource::collection($documents),
            'required' => $student->requiredDocumentStatuses(),
        ]);
    }

    public function store(StoreDocumentRequest $request, Student $student, StoreDocumentAction $action): JsonResponse
    {
        $document = $action->execute($student, $request->user(), $request->string('type')->toString(), $request->file('file'));

        return (new DocumentResource($document))->response()->setStatusCode(201);
    }

    public function download(Document $document): StreamedResponse
    {
        Gate::authorize('view', $document);
        abort_unless(Storage::disk('local')->exists($document->path), 404, __('messages.documents.file_missing'));

        return Storage::disk('local')->download($document->path, $document->original_name, [
            'Content-Type' => $document->mime,
        ]);
    }

    public function verify(VerifyDocumentRequest $request, Document $document, VerifyDocumentAction $action): DocumentResource
    {
        $document = $action->execute($document, $request->user(), $request->string('status')->toString(), $request->input('reason'));

        return new DocumentResource($document->load('verifier'));
    }
}
