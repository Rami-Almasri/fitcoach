<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;
use Spatie\Translatable\HasTranslations;

class Gym extends Model
{
    use Auditable, HasFactory, HasTranslations, SoftDeletes;

    public const STATUSES = ['active', 'trial', 'suspended', 'cancelled'];

    public array $translatable = ['description'];

    protected $fillable = [
        'name', 'slug', 'description', 'logo_path', 'favicon_path', 'cover_path', 'email', 'phone',
        'address', 'city', 'country', 'website', 'timezone', 'currency', 'locale', 'social_links',
        'business_hours', 'branding', 'status', 'trial_ends_at', 'suspended_at', 'suspension_reason', 'onboarding',
    ];

    protected function casts(): array
    {
        return [
            'social_links' => 'array',
            'business_hours' => 'array',
            'branding' => 'array',
            'onboarding' => 'array',
            'trial_ends_at' => 'datetime',
            'suspended_at' => 'datetime',
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function coaches(): HasMany
    {
        return $this->hasMany(Coach::class);
    }

    public function players(): HasMany
    {
        return $this->hasMany(Player::class);
    }

    public function isOperational(): bool
    {
        return in_array($this->status, ['active', 'trial'], true);
    }

    public function fileUrl(?string $path): ?string
    {
        return $path ? Storage::disk('public')->url($path) : null;
    }

    /** Branding with platform fallbacks resolved. */
    public function resolvedBranding(): array
    {
        $b = $this->branding ?? [];

        return [
            'app_name' => $b['app_name'] ?? $this->name,
            'primary_color' => $b['primary_color'] ?? null,
            'secondary_color' => $b['secondary_color'] ?? null,
            'accent_color' => $b['accent_color'] ?? null,
            'font_family' => $b['font_family'] ?? null,
            'email_sender_name' => $b['email_sender_name'] ?? $this->name,
            'support_email' => $b['support_email'] ?? $this->email,
            'default_theme' => $b['default_theme'] ?? 'system',
        ];
    }
}
