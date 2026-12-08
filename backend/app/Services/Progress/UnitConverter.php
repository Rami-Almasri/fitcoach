<?php

namespace App\Services\Progress;

use App\Models\MeasurementType;
use Illuminate\Validation\ValidationException;

/**
 * Measurement values are stored in canonical units (kg, cm, %) and converted for display
 * according to the gym unit settings (units.weight kg|lb, units.height cm|ft_in → cm|in).
 */
class UnitConverter
{
    public const KG_PER_LB = 0.45359237;

    public const CM_PER_IN = 2.54;

    /** Accepted input units per kind (first = canonical). */
    public const UNITS = ['weight' => ['kg', 'lb'], 'length' => ['cm', 'in'], 'percent' => ['%']];

    public static function kgToLb(float $kg): float
    {
        return $kg / self::KG_PER_LB;
    }

    public static function lbToKg(float $lb): float
    {
        return $lb * self::KG_PER_LB;
    }

    public static function cmToIn(float $cm): float
    {
        return $cm / self::CM_PER_IN;
    }

    public static function inToCm(float $in): float
    {
        return $in * self::CM_PER_IN;
    }

    /** Convert an input value/unit to the canonical storage unit. @return array{0: float, 1: string} */
    public function toCanonical(MeasurementType $type, float $value, ?string $unit): array
    {
        $canonical = $type->canonicalUnit();
        $unit = $unit === null || $unit === '' ? $canonical : strtolower($unit);
        $allowed = self::UNITS[$type->unit_kind] ?? null;

        if ($allowed === null) {
            // count/custom: free unit, stored as given (defaults to type default unit)
            return [round($value, 2), $unit ?: (string) $type->default_unit];
        }
        if (! in_array($unit, $allowed, true)) {
            throw ValidationException::withMessages(['unit' => [__('progress.unit_not_allowed')]]);
        }

        $converted = match ($unit) {
            'lb' => self::lbToKg($value),
            'in' => self::inToCm($value),
            default => $value,
        };

        return [round($converted, 2), $canonical];
    }

    /** Display unit for a measurement kind according to gym settings. */
    public function displayUnit(MeasurementType $type): string
    {
        return match ($type->unit_kind) {
            'weight' => settings()->get('units.weight', 'kg') === 'lb' ? 'lb' : 'kg',
            'length' => settings()->get('units.height', 'cm') === 'ft_in' ? 'in' : 'cm',
            default => $type->canonicalUnit(),
        };
    }

    /** @return array{value: float|null, unit: string} */
    public function toDisplay(MeasurementType $type, ?float $value, ?string $storedUnit = null): array
    {
        $unit = $this->displayUnit($type);
        if ($value === null) {
            return ['value' => null, 'unit' => $unit];
        }
        $from = $storedUnit ?: $type->canonicalUnit();
        $converted = match (true) {
            $from === 'kg' && $unit === 'lb' => self::kgToLb($value),
            $from === 'cm' && $unit === 'in' => self::cmToIn($value),
            default => $value,
        };
        if (! in_array($type->unit_kind, ['weight', 'length'], true)) {
            $unit = $storedUnit ?: $unit;
        }

        return ['value' => round($converted, 1), 'unit' => $unit];
    }
}
