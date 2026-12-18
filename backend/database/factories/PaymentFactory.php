<?php

namespace Database\Factories;

use App\Models\Payment;
use App\Models\Student;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Payment> */
class PaymentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => Student::factory(),
            'amount_cents' => 50000,
            'method' => 'transfer',
            'source' => 'online',
            'receipt_path' => null,
            'status' => 'pending',
        ];
    }

    public function valid(): static
    {
        return $this->state(['status' => 'valid', 'verified_at' => now()]);
    }

    public function rejected(): static
    {
        return $this->state(['status' => 'rejected', 'rejection_reason' => 'Unreadable receipt', 'verified_at' => now()]);
    }

    public function withReceipt(string $path = 'receipts/test/receipt.pdf'): static
    {
        return $this->state(['receipt_path' => $path, 'receipt_original_name' => 'receipt.pdf', 'receipt_mime' => 'application/pdf']);
    }
}
