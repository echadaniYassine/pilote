<?php

namespace App\Actions\Payments;

use App\Models\Payment;
use App\Models\Student;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class StoreOnlinePaymentAction
{
    public function __construct(private EnsureBalanceAllows $balance) {}

    /** The student declares a payment with a receipt; it waits for verification (pending). */
    public function execute(Student $student, User $user, int $amountCents, string $method, UploadedFile $receipt): Payment
    {
        $path = $receipt->store("receipts/{$student->id}", 'local');

        try {
            return DB::transaction(function () use ($student, $user, $amountCents, $method, $receipt, $path) {
                $student = Student::query()->with('licenceType')->lockForUpdate()->findOrFail($student->id);
                $this->balance->execute($student, $amountCents);

                return Payment::create([
                    'student_id' => $student->id,
                    'amount_cents' => $amountCents,
                    'method' => $method,
                    'source' => 'online',
                    'receipt_path' => $path,
                    'receipt_original_name' => mb_substr($receipt->getClientOriginalName(), 0, 255),
                    'receipt_mime' => $receipt->getMimeType(),
                    'status' => 'pending',
                    'created_by' => $user->id,
                ]);
            });
        } catch (\Throwable $e) {
            Storage::disk('local')->delete($path);
            throw $e;
        }
    }
}
