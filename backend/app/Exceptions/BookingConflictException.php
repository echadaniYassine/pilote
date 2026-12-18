<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/** Double booking of an instructor, a vehicle or a student: HTTP 409. */
class BookingConflictException extends RuntimeException
{
    /** @param array<int, 'instructor'|'vehicle'|'student'> $conflicts */
    public function __construct(public readonly array $conflicts)
    {
        parent::__construct('Double booking: '.implode(', ', $conflicts));
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => __('messages.lessons.double_booking'),
            'conflicts' => $this->conflicts,
            'details' => array_map(fn ($c) => __("messages.lessons.conflicts.$c"), $this->conflicts),
        ], 409);
    }
}
