<?php

namespace Database\Factories;

use App\Models\Document;
use App\Models\Student;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Document> */
class DocumentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => Student::factory(),
            'type' => 'id_card',
            'path' => 'documents/'.Str::random(40).'.pdf',
            'original_name' => 'document.pdf',
            'mime' => 'application/pdf',
            'size' => 1024,
            'status' => 'pending',
        ];
    }

    public function valid(): static
    {
        return $this->state(['status' => 'valid', 'verified_at' => now()]);
    }
}
