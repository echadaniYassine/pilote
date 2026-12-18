<?php

return [
    'greeting' => 'Hello :name,',
    'salutation' => 'The :school team',
    'open' => 'Open Pilote',
    'demo' => 'Demo application: this message was sent from invented demo data.',
    'exam_types' => ['theory' => 'theory', 'practical' => 'practical'],

    'exam_reminder' => [
        'title' => 'Exam in 3 days',
        'body' => 'Your :type exam is on :date. Good luck!',
    ],
    'balance_reminder' => [
        'title' => 'Remaining balance',
        'body' => 'Your remaining balance is :amount MAD.',
    ],
    'lesson_approved' => [
        'title' => 'Lesson approved',
        'body' => 'Your lesson on :date at :time is approved.',
    ],
    'lesson_refused' => [
        'title' => 'Lesson request refused',
        'body' => 'Your lesson request for :date at :time was refused. Reason: :reason',
    ],
    'payment_verified' => [
        'title' => 'Payment verified',
        'body' => 'Your payment of :amount MAD has been verified.',
    ],
    'payment_rejected' => [
        'title' => 'Payment rejected',
        'body' => 'Your payment of :amount MAD was rejected. Reason: :reason',
    ],
    'document_rejected' => [
        'title' => 'Document rejected',
        'body' => 'Your document ":document" was rejected. Reason: :reason',
    ],
    'documents_missing' => [
        'title' => 'Missing documents',
        'body' => 'Your file is not complete. Still needed: :documents.',
    ],
    'ticket_answered' => [
        'title' => 'Support reply',
        'body' => 'Your request ":subject" has a new reply.',
    ],
    'reset_password' => [
        'subject' => 'Reset your password',
        'line' => 'You are receiving this email because we received a password reset request for your account.',
        'action' => 'Reset password',
        'expire' => 'This link will expire in :count minutes.',
        'ignore' => 'If you did not request a password reset, no further action is required.',
    ],
];
