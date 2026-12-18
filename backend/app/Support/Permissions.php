<?php

namespace App\Support;

/**
 * Single source of truth for roles and permission names.
 * The default matrix is what the seeder installs; the admin can edit it later.
 */
final class Permissions
{
    public const ROLES = ['admin', 'secretary', 'instructor', 'student'];

    public const STAFF_ROLES = ['admin', 'secretary', 'instructor'];

    /** permission name => group (used by the permissions screen) */
    public const ALL = [
        'users.manage' => 'users',
        'students.create' => 'students',
        'settings.edit' => 'settings',
        'students.view_all' => 'students',
        'students.view_own' => 'students',
        'documents.verify' => 'documents',
        'documents.upload' => 'documents',
        'payments.verify' => 'payments',
        'payments.record' => 'payments',
        'payments.upload_receipt' => 'payments',
        'lessons.approve' => 'lessons',
        'lessons.request' => 'lessons',
        'schedule.view_all' => 'lessons',
        'schedule.view_own' => 'lessons',
        'vehicles.manage' => 'vehicles',
        'exams.record' => 'exams',
        'certificates.generate' => 'certificates',
        'tickets.answer' => 'support',
        'tickets.create' => 'support',
        'dashboard.view' => 'admin',
        'audit.view' => 'admin',
        'permissions.manage' => 'admin',
    ];

    /** Permissions the admin role can never lose (no lock-out). */
    public const LOCKED = [
        'admin' => ['permissions.manage', 'users.manage', 'settings.edit', 'audit.view'],
    ];

    public static function names(): array
    {
        return array_keys(self::ALL);
    }

    /** Default seeded matrix (handoff section 4). */
    public static function defaults(): array
    {
        return [
            'admin' => [
                'users.manage', 'students.create', 'settings.edit', 'students.view_all',
                'documents.verify', 'documents.upload', 'payments.verify', 'payments.record',
                'lessons.approve', 'schedule.view_all', 'vehicles.manage', 'exams.record',
                'certificates.generate', 'tickets.answer', 'dashboard.view', 'audit.view',
                'permissions.manage',
            ],
            'secretary' => [
                'students.create', 'students.view_all', 'documents.verify', 'documents.upload',
                'payments.verify', 'payments.record', 'lessons.approve', 'schedule.view_all',
                'exams.record', 'certificates.generate', 'tickets.answer',
            ],
            'instructor' => [
                'students.view_own', 'schedule.view_own',
            ],
            'student' => [
                'students.view_own', 'documents.upload', 'payments.upload_receipt', 'lessons.request',
                'schedule.view_own', 'certificates.generate', 'tickets.create',
            ],
        ];
    }

    public static function lockedFor(string $role): array
    {
        return self::LOCKED[$role] ?? [];
    }
}
