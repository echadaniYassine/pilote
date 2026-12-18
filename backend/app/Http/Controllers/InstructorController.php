<?php

namespace App\Http\Controllers;

use App\Http\Resources\InstructorResource;
use App\Models\User;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class InstructorController extends Controller
{
    /** Instructors for selects (not paginated). */
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('viewInstructors', User::class);

        return InstructorResource::collection(User::role('instructor')->orderBy('name')->get());
    }
}
