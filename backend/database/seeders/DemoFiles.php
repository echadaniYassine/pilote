<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Tiny placeholder files for the demo (never real documents). */
final class DemoFiles
{
    public static function pdf(string $folder, string $title): array
    {
        $text = 'DEMO - '.preg_replace('/[^A-Za-z0-9 .-]/', '', $title).' - not a real document';
        $stream = "BT /F1 14 Tf 40 780 Td ({$text}) Tj ET";
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
            '<< /Length '.strlen($stream)." >>\nstream\n{$stream}\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [];
        foreach ($objects as $i => $object) {
            $offsets[] = strlen($pdf);
            $pdf .= ($i + 1)." 0 obj\n{$object}\nendobj\n";
        }
        $xref = strlen($pdf);
        $pdf .= "xref\n0 ".(count($objects) + 1)."\n0000000000 65535 f \n";
        foreach ($offsets as $offset) {
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }
        $pdf .= 'trailer << /Size '.(count($objects) + 1)." /Root 1 0 R >>\nstartxref\n{$xref}\n%%EOF\n";

        return self::put($folder, 'pdf', $pdf, 'application/pdf');
    }

    public static function png(string $folder, string $label, int $width = 320, int $height = 200, array $rgb = [37, 99, 235]): array
    {
        $image = imagecreatetruecolor($width, $height);
        imagefill($image, 0, 0, imagecolorallocate($image, ...$rgb));
        $white = imagecolorallocate($image, 255, 255, 255);
        imagestring($image, 5, 12, (int) ($height / 2) - 8, $label, $white);
        imagestring($image, 2, 12, $height - 20, 'DEMO', $white);

        ob_start();
        imagepng($image);
        $png = (string) ob_get_clean();
        imagedestroy($image);

        return self::put($folder, 'png', $png, 'image/png');
    }

    /** A transparent PNG with a hand-drawn looking line, for the certificate signature. */
    public static function signature(): string
    {
        $image = imagecreatetruecolor(240, 80);
        imagesavealpha($image, true);
        imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));
        $ink = imagecolorallocate($image, 30, 58, 138);
        imagesetthickness($image, 3);
        $points = [10, 60, 40, 20, 70, 55, 100, 25, 130, 58, 160, 30, 190, 50, 230, 35];
        for ($i = 0; $i < count($points) - 2; $i += 2) {
            imageline($image, $points[$i], $points[$i + 1], $points[$i + 2], $points[$i + 3], $ink);
        }

        ob_start();
        imagepng($image);
        $png = (string) ob_get_clean();
        imagedestroy($image);

        return self::put('settings', 'png', $png, 'image/png')['path'];
    }

    private static function put(string $folder, string $extension, string $content, string $mime): array
    {
        $path = trim($folder, '/').'/'.Str::random(40).'.'.$extension;
        Storage::disk('local')->put($path, $content);

        return ['path' => $path, 'size' => strlen($content), 'mime' => $mime];
    }
}
