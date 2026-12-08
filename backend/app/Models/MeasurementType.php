<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

/** Shared library: body measurement definitions (Body Weight, Waist, ...). */
class MeasurementType extends Model
{
    use Auditable, HasTranslations, SharedLibrary, SoftDeletes;

    public const UNIT_KINDS = ['length', 'weight', 'percent', 'count', 'custom'];

    /** Canonical (storage) unit per kind. */
    public const CANONICAL_UNITS = ['length' => 'cm', 'weight' => 'kg', 'percent' => '%', 'count' => null, 'custom' => null];

    public const BODY_WEIGHT = 'body-weight';

    public const BODY_FAT = 'body-fat';

    public array $translatable = ['name'];

    protected $fillable = ['gym_id', 'slug', 'name', 'unit_kind', 'default_unit', 'sort_order', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'sort_order' => 'integer'];
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /** Unit values are stored in. */
    public function canonicalUnit(): string
    {
        return self::CANONICAL_UNITS[$this->unit_kind] ?? ($this->default_unit ?: '');
    }
}
