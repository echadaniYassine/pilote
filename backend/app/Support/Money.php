<?php

namespace App\Support;

final class Money
{
    /** 150000 => "1 500.00" (amounts are stored as integer centimes). */
    public static function format(int $cents): string
    {
        return number_format($cents / 100, 2, '.', ' ');
    }
}
