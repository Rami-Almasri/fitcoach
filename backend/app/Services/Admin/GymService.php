<?php

namespace App\Services\Admin;

use App\Models\Coach;
use App\Models\Gym;
use App\Models\Player;
use App\Models\User;
use App\Services\Media\MediaService;
use App\Support\Admin\Translatable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** Gym (tenant) administration: profile updates, branding media, status, onboarding progress. */
class GymService
{
    public const MEDIA_TYPES = ['logo' => 'logo_path', 'favicon' => 'favicon_path', 'cover' => 'cover_path'];

    public const PROFILE_FIELDS = [
        'name', 'slug', 'email', 'phone', 'address', 'city', 'country', 'website', 'timezone', 'currency', 'locale',
        'social_links', 'business_hours', 'branding', 'status', 'trial_ends_at',
    ];

    public function __construct(private MediaService $media)
    {
    }

    public function update(Gym $gym, array $data): Gym
    {
        $gym->fill(array_intersect_key($data, array_flip(self::PROFILE_FIELDS)));
        if (array_key_exists('description', $data)) {
            Translatable::fill($gym, 'description', $data['description']);
        }
        if (isset($data['branding'])) {
            // Partial branding updates merge into the existing branding.
            $gym->branding = array_merge($gym->getOriginal('branding') ?? [], $data['branding']);
        }
        if (array_intersect(array_keys($data), ['timezone', 'currency', 'locale'])) {
            $gym->onboarding = array_merge($gym->onboarding ?? [], ['localization_confirmed' => true]);
        }
        $gym->save();

        return $gym;
    }

    public function storeMedia(Gym $gym, string $type, UploadedFile $file): Gym
    {
        $column = self::MEDIA_TYPES[$type];
        $old = $gym->{$column};
        $path = $this->media->storePublicImage($file, "gyms/{$gym->id}/branding");
        $gym->forceFill([$column => $path])->save();
        if ($old && $old !== $path) {
            Storage::disk('public')->delete($old);
        }

        return $gym;
    }

    public function deleteMedia(Gym $gym, string $type): Gym
    {
        $column = self::MEDIA_TYPES[$type];
        if ($gym->{$column}) {
            Storage::disk('public')->delete($gym->{$column});
            $gym->forceFill([$column => null])->save();
        }

        return $gym;
    }

    public function suspend(Gym $gym, ?string $reason): Gym
    {
        DB::transaction(function () use ($gym, $reason) {
            $gym->forceFill(['status' => 'suspended', 'suspended_at' => now(), 'suspension_reason' => $reason])->save();
            // Sign everyone out of the suspended tenant.
            DB::table('personal_access_tokens')
                ->where('tokenable_type', (new User)->getMorphClass())
                ->whereIn('tokenable_id', User::where('gym_id', $gym->id)->select('id'))
                ->delete();
        });

        return $gym;
    }

    public function activate(Gym $gym): Gym
    {
        $gym->forceFill(['status' => 'active', 'suspended_at' => null, 'suspension_reason' => null])->save();

        return $gym;
    }

    /** Count block used by list (withCount) and show. */
    public function counts(Gym $gym): array
    {
        $players = Player::withoutGymScope()->where('gym_id', $gym->id)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active")
            ->first();

        return [
            'coaches' => Coach::withoutGymScope()->where('gym_id', $gym->id)->count(),
            'players' => (int) ($players->total ?? 0),
            'active_players' => (int) ($players->active ?? 0),
            'users' => User::where('gym_id', $gym->id)->count(),
        ];
    }

    /** Onboarding checklist for gym owners. */
    public function onboarding(Gym $gym): array
    {
        $branding = $gym->branding ?? [];
        $steps = [
            'info' => filled($gym->name) && filled($gym->email) && filled($gym->phone) && filled($gym->city) && filled($gym->country),
            'logo' => filled($gym->logo_path),
            'branding' => filled($branding['primary_color'] ?? null),
            'hours' => ! empty($gym->business_hours),
            'localization' => filled($gym->timezone) && filled($gym->currency)
                && (($gym->onboarding['localization_confirmed'] ?? false) || $gym->timezone !== 'UTC'),
            'first_coach' => Coach::withoutGymScope()->where('gym_id', $gym->id)->exists(),
            'first_player' => Player::withoutGymScope()->where('gym_id', $gym->id)->exists(),
        ];
        $completed = count(array_filter($steps));

        return [
            'steps' => collect($steps)->map(fn ($done, $key) => ['key' => $key, 'completed' => $done])->values()->all(),
            'completed' => $completed,
            'total' => count($steps),
            'percent' => (int) round($completed / count($steps) * 100),
            'is_complete' => $completed === count($steps),
        ];
    }
}
