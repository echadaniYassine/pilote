<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>Reçu de paiement {{ $number }}</title>
    <style>
        @page { margin: 28px 32px; }
        body { font-family: "DejaVu Sans", sans-serif; font-size: 11px; color: #1f2937; }
        h1 { font-size: 18px; margin: 0 0 4px; color: #1e40af; }
        .muted { color: #6b7280; }
        .demo { margin-top: 6px; padding: 4px 8px; border: 1px solid #f59e0b; color: #92400e; font-size: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        td { padding: 6px 4px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
        td.label { width: 40%; color: #6b7280; }
        .amount { font-size: 16px; font-weight: bold; color: #0f766e; }
        .footer { margin-top: 24px; font-size: 10px; }
    </style>
</head>
<body>
    <h1>{{ $school['name'] }}</h1>
    <div class="muted">
        {{ collect([$school['address'] ?? null, $school['city'] ?? null, $school['phone'] ?? null])->filter()->implode(' · ') }}
    </div>
    <div class="demo">Document de démonstration, non officiel.</div>

    <h2 style="font-size: 14px; margin-top: 18px;">Reçu de paiement n° {{ $number }}</h2>

    <table>
        <tr><td class="label">Élève</td><td>{{ $payment->student->user->name }}</td></tr>
        <tr><td class="label">CIN</td><td>{{ $payment->student->cin }}</td></tr>
        <tr><td class="label">Formation</td><td>{{ $payment->student->licenceType?->name }}</td></tr>
        <tr><td class="label">Montant</td><td class="amount">{{ $amount }} MAD</td></tr>
        <tr><td class="label">Mode de paiement</td><td>{{ $payment->method === 'cash' ? 'Espèces' : 'Virement' }}</td></tr>
        <tr><td class="label">Origine</td><td>{{ $payment->source === 'online' ? 'En ligne (justificatif)' : 'Au bureau' }}</td></tr>
        <tr><td class="label">Date de paiement</td><td>{{ $payment->created_at->format('d/m/Y') }}</td></tr>
        <tr><td class="label">Validé par</td><td>{{ $payment->verifier?->name ?? '—' }}, le {{ $payment->verified_at?->format('d/m/Y H:i') }}</td></tr>
    </table>

    <p class="footer muted">Reçu généré le {{ now()->format('d/m/Y à H:i') }}.</p>
</body>
</html>
