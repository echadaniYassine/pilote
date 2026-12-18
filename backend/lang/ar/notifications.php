<?php

return [
    'greeting' => 'مرحبًا :name،',
    'salutation' => 'فريق :school',
    'open' => 'افتح Pilote',
    'demo' => 'تطبيق تجريبي: هذه الرسالة مرسلة من بيانات تجريبية مختلقة.',
    'exam_types' => ['theory' => 'النظري', 'practical' => 'التطبيقي'],

    'exam_reminder' => [
        'title' => 'امتحان بعد 3 أيام',
        'body' => 'امتحانك :type يوم :date. بالتوفيق!',
    ],
    'balance_reminder' => [
        'title' => 'المبلغ المتبقي',
        'body' => 'المبلغ المتبقي عليك هو :amount درهم.',
    ],
    'lesson_approved' => [
        'title' => 'تم قبول الدرس',
        'body' => 'تم قبول درسك يوم :date على الساعة :time.',
    ],
    'lesson_refused' => [
        'title' => 'تم رفض طلب الدرس',
        'body' => 'تم رفض طلب درسك يوم :date على الساعة :time. السبب: :reason',
    ],
    'payment_verified' => [
        'title' => 'تم التحقق من الدفعة',
        'body' => 'تم التحقق من دفعتك بمبلغ :amount درهم.',
    ],
    'payment_rejected' => [
        'title' => 'تم رفض الدفعة',
        'body' => 'تم رفض دفعتك بمبلغ :amount درهم. السبب: :reason',
    ],
    'document_rejected' => [
        'title' => 'تم رفض الوثيقة',
        'body' => 'تم رفض وثيقتك «:document». السبب: :reason',
    ],
    'documents_missing' => [
        'title' => 'وثائق ناقصة',
        'body' => 'ملفك غير مكتمل. الوثائق الناقصة: :documents.',
    ],
    'ticket_answered' => [
        'title' => 'رد الدعم',
        'body' => 'تلقى طلبك «:subject» ردًا جديدًا.',
    ],
    'reset_password' => [
        'subject' => 'إعادة تعيين كلمة المرور',
        'line' => 'تتلقى هذه الرسالة لأننا تلقينا طلبًا لإعادة تعيين كلمة المرور لحسابك.',
        'action' => 'إعادة تعيين كلمة المرور',
        'expire' => 'تنتهي صلاحية هذا الرابط بعد :count دقيقة.',
        'ignore' => 'إذا لم تطلب إعادة تعيين كلمة المرور، فلا داعي لأي إجراء.',
    ],
];
