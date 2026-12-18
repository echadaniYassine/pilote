<?php

namespace App\Http\Resources;

use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Payment */
class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student' => [
                'id' => $this->student->id,
                'name' => $this->student->user->name,
                'cin' => $this->student->cin,
            ],
            'amount_cents' => $this->amount_cents,
            'method' => $this->method,
            'source' => $this->source,
            'status' => $this->status,
            'rejection_reason' => $this->rejection_reason,
            'has_receipt' => $this->hasReceipt(),
            'receipt_url' => $this->hasReceipt() ? "/api/payments/{$this->id}/receipt" : null,
            'printable_url' => $this->status === 'valid' ? "/api/payments/{$this->id}/printable" : null,
            'verified_by' => $this->verifier ? ['id' => $this->verifier->id, 'name' => $this->verifier->name] : null,
            'verified_at' => $this->verified_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
