<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class AuditLogger
{
    /**
     * Record a sensitive action. $subject may be a model or a [type, id] pair.
     */
    public function log(string $action, Model|array|null $subject = null, ?array $old = null, ?array $new = null): AuditLog
    {
        [$type, $id] = match (true) {
            $subject instanceof Model => [Str::snake(class_basename($subject)), $subject->getKey()],
            is_array($subject) => [$subject[0] ?? null, $subject[1] ?? null],
            default => [null, null],
        };

        return AuditLog::create([
            'user_id' => Auth::id(),
            'action' => $action,
            'subject_type' => $type,
            'subject_id' => $id,
            'old_values' => $old,
            'new_values' => $new,
            'created_at' => now(),
        ]);
    }
}
