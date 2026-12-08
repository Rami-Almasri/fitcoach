<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class MealPlan extends Model
{
    use Auditable, BelongsToGym, SoftDeletes;

    public const STATUSES = ['draft', 'active', 'archived'];

    protected $fillable = [
        'gym_id', 'created_by', 'name', 'description', 'is_template', 'goal', 'total_calories', 'total_protein_g',
        'total_carbs_g', 'total_fat_g', 'status',
    ];

    protected function casts(): array
    {
        return [
            'is_template' => 'boolean',
            'total_calories' => 'float',
            'total_protein_g' => 'float',
            'total_carbs_g' => 'float',
            'total_fat_g' => 'float',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by')->withTrashed();
    }

    public function meals(): HasMany
    {
        return $this->hasMany(MealPlanMeal::class)->orderBy('order')->orderBy('id');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(MealPlanAssignment::class);
    }

    public function isEditableBy(User $user): bool
    {
        return $user->is_super_admin || $this->created_by === $user->id || $user->can('players.view_all');
    }
}
