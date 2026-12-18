<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>Attestation de fin de formation</title>
    <style>
        @page { margin: 18pt; }
        body { margin: 0; font-family: "DejaVu Sans", sans-serif; color: #1f2937; }
        .page { position: relative; height: 515pt; padding: 16pt 32pt; border: 3px double #1e40af; }
        .demo { position: absolute; top: 8pt; right: 12pt; font-size: 10px; color: #b45309; border: 1px solid #f59e0b; padding: 3px 8px; }
        .header { text-align: center; }
        .logo { max-height: 70px; max-width: 180px; }
        .school { font-size: 16px; font-weight: bold; color: #1e40af; margin-top: 6px; }
        .city { font-size: 11px; color: #6b7280; }
        h1 { text-align: center; font-size: 28px; margin: 18px 0 6px; color: #0f766e; letter-spacing: 1px; }
        .subtitle { text-align: center; font-size: 11px; color: #6b7280; margin-bottom: 22px; }
        .wording { font-size: 13px; line-height: 1.6; text-align: center; margin: 0 40px 18px; }
        .name { text-align: center; font-size: 22px; font-weight: bold; margin: 10px 0 18px; }
        table.details { margin: 0 auto; border-collapse: collapse; font-size: 12px; }
        table.details td { padding: 4px 14px; }
        table.details td.label { color: #6b7280; text-align: right; }
        .footer { width: 100%; margin-top: 28pt; border-collapse: collapse; }
        .footer td { vertical-align: bottom; }
        .issued { font-size: 11px; color: #374151; }
        .sign { width: 240px; text-align: center; font-size: 11px; }
        .sign img { max-height: 70px; max-width: 200px; }
        .stamp { margin-top: 6px; padding: 8px; border: 2px solid #0f766e; color: #0f766e; border-radius: 6px; font-weight: bold; }
    </style>
</head>
<body>
<div class="page">
    <div class="demo">Document de démonstration, non officiel</div>

    <div class="header">
        @if ($logo)
            <img class="logo" src="{{ $logo }}" alt="Logo">
        @endif
        <div class="school">{{ $data['school_name'] }}</div>
        @if ($data['school_city'])
            <div class="city">{{ $data['school_city'] }}</div>
        @endif
    </div>

    <h1>Attestation de fin de formation</h1>
    <div class="subtitle">Document de démonstration, non officiel</div>

    <p class="wording">{{ $data['wording'] }}</p>

    <div class="name">{{ $data['student_name'] }}</div>

    <table class="details">
        <tr><td class="label">CIN</td><td>{{ $data['cin'] }}</td></tr>
        <tr><td class="label">Catégorie</td><td>{{ $data['licence_name'] }} ({{ $data['licence_code'] }})</td></tr>
        <tr>
            <td class="label">Période de formation</td>
            <td>
                du {{ \Carbon\Carbon::parse($data['training_start'])->format('d/m/Y') }}
                @if ($data['training_end'])
                    au {{ \Carbon\Carbon::parse($data['training_end'])->format('d/m/Y') }}
                @endif
            </td>
        </tr>
        <tr><td class="label">Heures de théorie</td><td>{{ rtrim(rtrim(number_format($data['theory_hours'], 1, ',', ' '), '0'), ',') }} h</td></tr>
        <tr><td class="label">Heures de pratique</td><td>{{ rtrim(rtrim(number_format($data['practice_hours'], 1, ',', ' '), '0'), ',') }} h</td></tr>
    </table>

    <table class="footer">
        <tr>
            <td class="issued">
                Fait{{ $data['school_city'] ? ' à '.$data['school_city'] : '' }}, le {{ \Carbon\Carbon::parse($data['issued_at'])->format('d/m/Y') }}
            </td>
            <td class="sign">
                @if ($signature)
                    <img src="{{ $signature }}" alt="Signature"><br>
                @endif
                @if ($data['stamp_text'])
                    <div class="stamp">{{ $data['stamp_text'] }}</div>
                @endif
            </td>
        </tr>
    </table>
</div>
</body>
</html>
