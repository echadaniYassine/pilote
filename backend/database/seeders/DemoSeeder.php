<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\Document;
use App\Models\Exam;
use App\Models\Lesson;
use App\Models\LicenceType;
use App\Models\Payment;
use App\Models\Student;
use App\Models\Ticket;
use App\Models\User;
use App\Models\Vehicle;
use App\Notifications\ExamReminder;
use App\Notifications\LessonApproved;
use App\Notifications\PaymentRejected;
use App\Services\SettingsService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

/**
 * Invented demo school "Auto-école Atlas (démo)". DEMO DATA ONLY: every person, CIN,
 * phone number, plate and file here is made up. All demo accounts use the password "password".
 */
class DemoSeeder extends Seeder
{
    /** Occupied hours, to never create a double booking. */
    private array $busy = [];

    /** student id => [theory hours, practice hours] to create as completed lessons */
    private array $hours = [];

    private User $admin;

    private User $secretary;

    /** @var array<int, User> */
    private array $instructors = [];

    /** @var array<string, Vehicle> */
    private array $vehicles = [];

    public function run(): void
    {
        if (User::where('email', 'student@demo.pilote')->exists()) {
            $this->command?->warn('Demo data already present, skipping. Use migrate:fresh --seed to rebuild it.');

            return;
        }

        $this->settings();
        $this->staff();
        $this->fleet();

        $students = collect($this->studentRows())->map(fn (array $row) => $this->student($row));

        $students->each(fn (Student $student, int $i) => $this->documents($student, $i));
        $students->each(fn (Student $student, int $i) => $this->payments($student, $i));
        $this->lessons($students);
        $this->exams($students);
        $this->tickets($students);
        $this->notifications($students->first());
    }

    private function settings(): void
    {
        $settings = app(SettingsService::class);
        $settings->set('school', [
            'name' => 'Auto-école Atlas (démo)',
            'city' => 'Casablanca',
            'address' => '12, rue Imaginaire (adresse de démonstration)',
            'phone' => '0500000000',
        ]);
        $settings->set('certificate', [
            'school_name' => 'Auto-école Atlas (démo)',
            'wording' => 'L’auto-école Atlas atteste que l’élève nommé ci-dessous a suivi la formation théorique et pratique prévue pour la catégorie indiquée.',
            'stamp_text' => 'Auto-école Atlas (démo)',
            'logo_path' => DemoFiles::png('settings', 'AUTO-ECOLE ATLAS', 360, 90, [30, 64, 175])['path'],
            'signature_path' => DemoFiles::signature(),
        ]);
    }

    private function staff(): void
    {
        $this->admin = $this->user('Admin Atlas', 'admin@demo.pilote', 'admin');
        $this->secretary = $this->user('Nadia El Amrani', 'secretary@demo.pilote', 'secretary');
        $this->instructors = [
            $this->user('Karim Bennis', 'instructor@demo.pilote', 'instructor'),
            $this->user('Hamid Ouazzani', 'instructor2@demo.pilote', 'instructor'),
        ];
    }

    private function fleet(): void
    {
        $b = LicenceType::where('code', 'B')->value('id');
        $a = LicenceType::where('code', 'A')->value('id');

        $this->vehicles = [
            'B1' => Vehicle::create(['name' => 'Dacia Logan 1', 'plate' => '12345-A-6', 'licence_type_id' => $b, 'status' => 'active']),
            'B2' => Vehicle::create(['name' => 'Dacia Logan 2', 'plate' => '67890-B-6', 'licence_type_id' => $b, 'status' => 'active']),
            'A1' => Vehicle::create(['name' => 'Moto école 125', 'plate' => '24680-D-1', 'licence_type_id' => $a, 'status' => 'active']),
        ];
    }

    /** name, email, cin, licence, status, instructor index, theory hours done, practice hours done */
    private function studentRows(): array
    {
        return [
            ['Salma Bennani', 'student@demo.pilote', 'AB123456', 'B', 'active', 0, 14, 9],
            ['Youssef Alami', 'youssef@demo.pilote', 'CD234567', 'B', 'active', 0, 20, 20],
            ['Imane Chraibi', 'imane@demo.pilote', 'EE345678', 'B', 'active', 1, 10, 4],
            ['Omar Tazi', 'omar@demo.pilote', 'FG456789', 'A', 'active', 1, 12, 6],
            ['Khadija Berrada', 'khadija@demo.pilote', 'HH567890', 'B', 'active', 0, 8, 3],
            ['Mehdi Fassi', 'mehdi@demo.pilote', 'JK678901', 'B', 'active', null, 4, 0],
            ['Nora Idrissi', 'nora@demo.pilote', 'LM789012', 'A', 'active', 1, 6, 2],
            ['Hamza Kettani', 'hamza@demo.pilote', 'NP890123', 'B', 'active', 0, 16, 12],
            ['Sara Lahlou', 'sara@demo.pilote', 'QR901234', 'B', 'completed', 1, 20, 20],
            ['Anas Benjelloun', 'anas@demo.pilote', 'ST012345', 'B', 'active', null, 0, 0],
            ['Leila Sqalli', 'leila@demo.pilote', 'UV123450', 'A', 'archived', null, 2, 0],
            ['Rachid Naciri', 'rachid@demo.pilote', 'WX234501', 'B', 'active', 1, 6, 5],
        ];
    }

    private function student(array $row): Student
    {
        [$name, $email, $cin, $licence, $status, $instructor] = $row;

        $user = $this->user($name, $email, 'student');
        // Anas has just been registered: he must change his password at first login.
        $user->forceFill(['must_change_password' => $email === 'anas@demo.pilote'])->save();

        $student = Student::create([
            'user_id' => $user->id,
            'cin' => $cin,
            'phone' => '06000000'.str_pad((string) (Student::count() + 1), 2, '0', STR_PAD_LEFT),
            'licence_type_id' => LicenceType::where('code', $licence)->value('id'),
            'instructor_id' => $instructor === null ? null : $this->instructors[$instructor]->id,
            'status' => $status,
        ]);
        $student->created_at = now()->subWeeks(10);
        $student->save();
        $this->hours[$student->id] = [$row[6], $row[7]];

        return $student;
    }

    private function documents(Student $student, int $i): void
    {
        // status per required type (null = not uploaded yet)
        $plan = match ($i) {
            0 => ['id_card' => 'valid', 'medical_certificate' => 'valid', 'photos' => 'pending'],
            1, 8 => ['id_card' => 'valid', 'medical_certificate' => 'valid', 'photos' => 'valid'],
            2 => ['id_card' => 'valid', 'medical_certificate' => 'rejected', 'photos' => null],
            9 => ['id_card' => 'pending', 'medical_certificate' => null, 'photos' => null],
            default => ['id_card' => 'valid', 'medical_certificate' => $i % 2 ? 'valid' : 'pending', 'photos' => $i % 3 ? 'valid' : null],
        };

        foreach ($plan as $type => $status) {
            if ($status === null) {
                continue;
            }

            $file = $type === 'photos'
                ? DemoFiles::png("documents/{$student->id}", 'PHOTO DEMO', 200, 240, [15, 118, 110])
                : DemoFiles::pdf("documents/{$student->id}", "$type {$student->user->name}");

            Document::create([
                'student_id' => $student->id,
                'type' => $type,
                'path' => $file['path'],
                'original_name' => $type.($file['mime'] === 'image/png' ? '.png' : '.pdf'),
                'mime' => $file['mime'],
                'size' => $file['size'],
                'status' => $status,
                'rejection_reason' => $status === 'rejected' ? 'Document illisible, merci de le renvoyer (démo).' : null,
                'uploaded_by' => $student->user_id,
                'verified_by' => $status === 'pending' ? null : $this->secretary->id,
                'verified_at' => $status === 'pending' ? null : now()->subWeeks(6),
            ]);
        }
    }

    private function payments(Student $student, int $i): void
    {
        $price = $student->licenceType->price_cents;

        $rows = match ($i) {
            0 => [
                ['in_person', 'cash', 150000, 'valid', 5],
                ['online', 'transfer', 30000, 'rejected', 3],
                ['online', 'transfer', 50000, 'pending', 0],
            ],
            1, 8 => [['in_person', 'cash', $price, 'valid', 8]],
            2 => [['online', 'transfer', 100000, 'valid', 4], ['online', 'transfer', 100000, 'pending', 1]],
            3 => [['in_person', 'cash', 100000, 'valid', 6]],
            9 => [],
            default => array_filter([
                ['in_person', 'cash', 100000, 'valid', 6],
                $i % 2 ? ['online', 'transfer', 50000, 'pending', 0] : null,
            ]),
        };

        foreach ($rows as [$source, $method, $amount, $status, $weeksAgo]) {
            $receipt = $source === 'online'
                ? ($i % 2 ? DemoFiles::png("receipts/{$student->id}", 'RECU VIREMENT DEMO') : DemoFiles::pdf("receipts/{$student->id}", 'Recu de virement'))
                : null;
            $createdAt = now()->subWeeks($weeksAgo)->subDays(1)->setTime(10, 15);

            $payment = new Payment([
                'student_id' => $student->id,
                'amount_cents' => $amount,
                'method' => $method,
                'source' => $source,
                'receipt_path' => $receipt['path'] ?? null,
                'receipt_original_name' => $receipt ? 'recu.'.($receipt['mime'] === 'image/png' ? 'png' : 'pdf') : null,
                'receipt_mime' => $receipt['mime'] ?? null,
                'status' => $status,
                'rejection_reason' => $status === 'rejected' ? 'Le montant ne correspond pas au virement (démo).' : null,
                'verified_by' => $status === 'pending' ? null : $this->secretary->id,
                'verified_at' => $status === 'pending' ? null : $createdAt->copy()->addDay(),
                'created_by' => $source === 'online' ? $student->user_id : $this->secretary->id,
            ]);
            $payment->created_at = $createdAt;
            $payment->save();

            if ($source === 'online' && $status !== 'pending') {
                AuditLog::create([
                    'user_id' => $this->secretary->id,
                    'action' => $status === 'valid' ? 'payment.verified' : 'payment.rejected',
                    'subject_type' => 'payment',
                    'subject_id' => $payment->id,
                    'old_values' => ['status' => 'pending'],
                    'new_values' => ['status' => $status, 'amount_cents' => $amount, 'rejection_reason' => $payment->rejection_reason],
                    'created_at' => $payment->verified_at,
                ]);
            }
        }
    }

    private function lessons($students): void
    {
        $now = now();

        foreach ($students as $i => $student) {
            [$theory, $practice] = $this->hours[$student->id];
            $instructor = $student->instructor_id;
            $vehicle = $student->licenceType->code === 'A' ? $this->vehicles['A1']->id : $this->vehicles[$i % 2 ? 'B2' : 'B1']->id;

            // past theory classes (2 hours) and practice lessons (1 hour), all completed
            // spread over the last 8 weeks
            for ($h = 0; $h < $theory; $h += 2) {
                $from = $now->copy()->subDays(1 + intdiv($h * 56, max(1, $theory)));
                $this->place($student, 'theory', 'completed', 120, null, null, $from, $now->copy()->subWeeks(9));
            }
            for ($h = 0; $h < $practice; $h++) {
                $from = $now->copy()->subDays(1 + intdiv($h * 56, max(1, $practice)));
                $this->place($student, 'practice', 'completed', 60, $instructor ?? $this->instructors[0]->id, $vehicle, $from, $now->copy()->subWeeks(9));
            }

            // this week: an approved lesson for active students who are training
            if ($student->status === 'active' && $instructor && $practice < $student->licenceType->practice_hours) {
                $this->place($student, 'practice', 'approved', 60, $instructor, $vehicle, $now->copy()->addHours(2), $now->copy()->endOfWeek(), 1);
            }
        }

        // requests waiting for the secretary
        foreach ([0, 5, 9] as $i) {
            $this->place($students[$i], 'practice', 'requested', 60, null, null, $now->copy()->addDay()->startOfDay(), $now->copy()->addDays(8), 1, 'Si possible le matin (démo).');
        }

        // one refused and one cancelled for the history
        $refused = $this->place($students[4], 'practice', 'refused', 60, null, null, $now->copy()->subDays(3), $now->copy()->subWeeks(2));
        $refused?->update(['refusal_reason' => 'Aucun moniteur disponible à cette heure (démo).', 'approved_by' => $this->secretary->id]);
        $this->place($students[7], 'practice', 'cancelled', 60, null, null, $now->copy()->subDays(2), $now->copy()->subWeeks(2));
    }

    /**
     * Finds the first free slot between $from and $to (walking backwards when $direction = -1)
     * inside the default opening hours, and books it.
     */
    private function place(Student $student, string $type, string $status, int $minutes, ?int $instructor, ?int $vehicle, Carbon $from, Carbon $to, int $direction = -1, ?string $note = null): ?Lesson
    {
        $hours = $minutes === 120 ? [8, 10, 14, 16] : [8, 9, 10, 11, 14, 15, 16, 17];
        $day = $from->copy()->startOfDay();

        while ($direction < 0 ? $day >= $to->copy()->startOfDay() : $day <= $to) {
            if ($day->isoWeekday() <= 6) {
                foreach ($direction < 0 ? array_reverse($hours) : $hours as $hour) {
                    $start = $day->copy()->setTime($hour, 0);
                    if (($direction < 0 && $start > $from) || ($direction > 0 && $start < $from)) {
                        continue;
                    }

                    $keys = $this->keys($start, $minutes, $student->id, in_array($status, Lesson::BOOKED, true) ? $instructor : null, in_array($status, Lesson::BOOKED, true) ? $vehicle : null);
                    if (array_intersect_key($this->busy, array_flip($keys))) {
                        continue;
                    }
                    $this->busy += array_fill_keys($keys, true);

                    return Lesson::create([
                        'student_id' => $student->id,
                        'instructor_id' => $instructor,
                        'vehicle_id' => $vehicle,
                        'type' => $type,
                        'status' => $status,
                        'starts_at' => $start,
                        'ends_at' => $start->copy()->addMinutes($minutes),
                        'duration_minutes' => $minutes,
                        'note' => $note,
                        'approved_by' => in_array($status, Lesson::BOOKED, true) ? $this->secretary->id : null,
                    ]);
                }
            }
            $direction < 0 ? $day->subDay() : $day->addDay();
        }

        return null;
    }

    private function keys(Carbon $start, int $minutes, int $student, ?int $instructor, ?int $vehicle): array
    {
        $keys = [];
        for ($t = $start->copy(); $t < $start->copy()->addMinutes($minutes); $t->addHour()) {
            $hour = $t->format('Y-m-d H');
            $keys[] = "s{$student}|{$hour}";
            if ($instructor) {
                $keys[] = "i{$instructor}|{$hour}";
            }
            if ($vehicle) {
                $keys[] = "v{$vehicle}|{$hour}";
            }
        }

        return $keys;
    }

    private function exams($students): void
    {
        $rows = [
            [0, 'theory', -35, 'failed'], [0, 'theory', -14, 'passed'], [0, 'practical', 3, 'pending'],
            [1, 'theory', -28, 'passed'], [1, 'practical', 10, 'pending'],
            [2, 'theory', 3, 'pending'],
            [3, 'theory', -21, 'passed'],
            [4, 'theory', -10, 'failed'],
            [7, 'theory', -30, 'passed'], [7, 'practical', -7, 'failed'],
            [8, 'theory', -45, 'passed'], [8, 'practical', -20, 'failed'], [8, 'practical', -6, 'passed'],
        ];

        $attempts = [];
        foreach ($rows as [$i, $type, $days, $result]) {
            $student = $students[$i];
            $attempts[$student->id][$type] = ($attempts[$student->id][$type] ?? 0) + 1;

            Exam::create([
                'student_id' => $student->id,
                'type' => $type,
                'date' => now()->addDays($days)->toDateString(),
                'result' => $result,
                'attempt' => $attempts[$student->id][$type],
                'recorded_by' => $this->secretary->id,
            ]);
        }
    }

    private function tickets($students): void
    {
        Ticket::create([
            'student_id' => $students[0]->id,
            'subject' => 'Changer l’heure de ma prochaine leçon',
            'message' => 'Bonjour, est-il possible de décaler ma leçon de jeudi à 16 h ? Merci (message de démonstration).',
            'status' => 'open',
        ]);

        $answered = Ticket::create([
            'student_id' => $students[2]->id,
            'subject' => 'Certificat médical refusé',
            'message' => 'Pourquoi mon certificat médical a-t-il été refusé ? (message de démonstration)',
            'status' => 'answered',
        ]);
        $answered->replies()->create([
            'user_id' => $this->secretary->id,
            'message' => 'Bonjour, le scan était illisible. Merci d’envoyer une photo plus nette (réponse de démonstration).',
        ]);

        Ticket::create([
            'student_id' => $students[3]->id,
            'subject' => 'Date de l’examen théorique',
            'message' => 'Merci pour l’information, c’est réglé (message de démonstration).',
            'status' => 'closed',
        ]);
    }

    /** A few in-app notifications for the main demo student (no email sent while seeding). */
    private function notifications(Student $salma): void
    {
        $user = $salma->user;

        $rejected = $salma->payments()->where('status', 'rejected')->first();
        if ($rejected) {
            $user->notifyNow(new PaymentRejected($rejected), ['database']);
        }

        $exam = $salma->exams()->where('result', 'pending')->first();
        if ($exam) {
            $user->notifyNow(new ExamReminder($exam), ['database']);
        }

        $lesson = $salma->lessons()->where('status', 'approved')->first();
        if ($lesson) {
            $user->notifyNow(new LessonApproved($lesson), ['database']);
        }

        $user->notifications()->latest()->first()?->markAsRead();
    }

    private function user(string $name, string $email, string $role): User
    {
        $user = User::updateOrCreate(['email' => $email], [
            'name' => $name,
            'password' => 'password',
            'locale' => 'fr',
            'must_change_password' => false,
        ]);
        $user->syncRoles([$role]);

        return $user;
    }
}
