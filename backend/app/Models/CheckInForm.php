<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Translatable\HasTranslations;

class CheckInForm extends Model
{
    use Auditable, BelongsToGym, HasTranslations, SoftDeletes;

    public const FREQUENCIES = ['weekly', 'biweekly', 'monthly', 'once', 'custom'];

    public array $translatable = ['name', 'description'];

    protected $fillable = ['gym_id', 'created_by', 'name', 'description', 'frequency', 'custom_days', 'due_weekday', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean', 'custom_days' => 'integer', 'due_weekday' => 'integer'];
    }

    public function questions(): HasMany
    {
        return $this->hasMany(CheckInQuestion::class, 'form_id')->orderBy('order')->orderBy('id');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(CheckInAssignment::class, 'form_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }
}
