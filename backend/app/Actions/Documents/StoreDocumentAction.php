<?php

namespace App\Actions\Documents;

use App\Models\Document;
use App\Models\Student;
use App\Models\User;
use Illuminate\Http\UploadedFile;

class StoreDocumentAction
{
    /** Stores the file on the private disk under a random name; the document starts pending. */
    public function execute(Student $student, User $uploader, string $type, UploadedFile $file): Document
    {
        $path = $file->store("documents/{$student->id}", 'local');

        return Document::create([
            'student_id' => $student->id,
            'type' => $type,
            'path' => $path,
            'original_name' => mb_substr($file->getClientOriginalName(), 0, 255),
            'mime' => $file->getMimeType(),
            'size' => $file->getSize(),
            'status' => 'pending',
            'uploaded_by' => $uploader->id,
        ]);
    }
}
