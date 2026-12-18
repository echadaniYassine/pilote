<?php

return [
    'errors' => [
        'unauthenticated' => 'You are not signed in.',
        'forbidden' => 'You are not allowed to do this.',
        'not_found' => 'Not found.',
        'throttled' => 'Too many attempts. Please try again in a minute.',
        'http' => 'Request failed (:status).',
        'csrf' => 'Your session has expired. Please reload the page.',
        'server' => 'Something went wrong on the server.',
    ],
    'auth' => [
        'logged_out' => 'You are signed out.',
        'password_changed' => 'Your password has been changed.',
        'reset_link_sent' => 'If an account exists for this address, a reset link has been sent.',
        'password_reset' => 'Your password has been reset. You can sign in now.',
    ],
    'users' => [
        'cannot_delete_self' => 'You cannot delete your own account.',
        'cannot_demote_self' => 'You cannot remove the admin role from your own account.',
        'student_role_fixed' => 'A student account cannot change role.',
    ],
    'students' => [
        'not_a_student' => 'This account has no student file.',
        'instructor_invalid' => 'The selected user is not an instructor.',
    ],
    'documents' => [
        'types' => [
            'id_card' => 'ID card (CIN)',
            'medical_certificate' => 'Medical certificate',
            'photos' => 'ID photos',
            'proof_of_address' => 'Proof of address',
        ],
        'type_not_required' => 'This document type is not in the required list.',
        'only_pending' => 'Only pending documents can be verified.',
        'file_missing' => 'The file is missing on the server.',
    ],
    'payments' => [
        'remaining_balance' => 'Remaining balance: :amount MAD',
        'only_pending' => 'Only pending payments can be verified.',
        'only_valid_printable' => 'Only valid payments have a printable receipt.',
        'no_receipt' => 'This payment has no receipt file.',
    ],
    'lessons' => [
        'slot_unavailable' => 'This time slot is not available.',
        'outside_opening_hours' => 'This time is outside the opening hours.',
        'in_past' => 'You cannot book a time in the past.',
        'double_booking' => 'Double booking: this time is already taken.',
        'conflicts' => [
            'instructor' => 'The instructor already has a lesson at this time.',
            'vehicle' => 'The vehicle is already booked at this time.',
            'student' => 'The student already has a lesson at this time.',
        ],
        'only_requested' => 'Only lesson requests can be approved or refused.',
        'only_approved' => 'Only approved lessons can be completed.',
        'not_cancellable' => 'This lesson cannot be cancelled.',
        'vehicle_required' => 'A vehicle is required for a practice lesson.',
        'vehicle_unavailable' => 'This vehicle is not in service.',
        'not_instructor' => 'The selected user is not an instructor.',
    ],
    'permissions' => [
        'locked' => 'The permission :permission cannot be removed from the admin role.',
    ],
    'certificate' => [
        'not_eligible' => 'The student is not eligible for the certificate yet.',
    ],
    'tickets' => [
        'closed' => 'This ticket is closed.',
    ],
    'vehicles' => [
        'in_use' => 'This vehicle has upcoming lessons. Set it to maintenance or retired instead.',
    ],
];
