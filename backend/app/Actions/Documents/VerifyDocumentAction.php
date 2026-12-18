<?php

namespace App\Actions\Documents;

use App\Models\Document;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VerifyDocumentAction
{
    public function execute(Document $document, User $verifier, string $status, ?string $reason = null): Document
    {
        return DB::transaction(function () use ($document, $verifier, $status, $reason) {
            $document = Document::query()->lockForUpdate()->findOrFail($document->id);

            if ($document->status !== 'pending') {
                throw ValidationException::withMessages(['status' => __('messages.documents.only_pending')]);
            }

            $document->update([
                'status' => $status,
                'rejection_reason' => $status === 'rejected' ? $reason : null,
                'verified_by' => $verifier->id,
                'verified_at' => now(),
            ]);

            return $document;
        });
    }
}
