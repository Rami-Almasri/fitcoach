<?php

namespace App\Models;

use App\Models\Concerns\SharedLibrary;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Translatable\HasTranslations;

class CustomField extends Model
{
    use HasTranslations, SharedLibrary;

    public const TYPES = ['text', 'number', 'select', 'multiselect', 'boolean', 'date', 'textarea'];

    public const ENTITIES = ['player', 'coach'];

    public array $translatable = ['label', 'help_text'];

    protected $fillable = [
        'gym_id', 'entity_type', 'key', 'label', 'type', 'options', 'help_text', 'is_required', 'is_active',
        'visible_to_player', 'sort_order',
    ];

    protected function casts(): array
    {
        return ['options' => 'array', 'is_required' => 'boolean', 'is_active' => 'boolean', 'visible_to_player' => 'boolean'];
    }

    public function values(): HasMany
    {
        return $this->hasMany(CustomFieldValue::class);
    }
}
