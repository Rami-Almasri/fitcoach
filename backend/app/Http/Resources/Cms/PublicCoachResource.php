<?php

namespace App\Http\Resources\Cms;

use App\Models\Coach;
use App\Services\Cms\SeoService;
use App\Support\Cms\Localized;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public coach card / profile. Contact details are exposed ONLY when the coach opted in (coaches.show_contact).
 * Pass ->detailed() for the full profile (programs, availability, seo).
 *
 * @property Coach $resource
 */
class PublicCoachResource extends JsonResource
{
    private bool $detailed = false;

    private array $programs = [];

    public function detailed(array $programs = []): static
    {
        $this->detailed = true;
        $this->programs = $programs;

        return $this;
    }

    public static function headline(Coach $coach): ?string
    {
        $raw = $coach->getAttributes()['headline'] ?? null;
        $value = is_string($raw) ? json_decode($raw, true) : $raw;

        return Localized::pick($value);
    }

    public static function showsContact(Coach $coach): bool
    {
        return (bool) ($coach->getAttributes()['show_contact'] ?? false);
    }

    public function toArray(Request $request): array
    {
        /** @var Coach $coach */
        $coach = $this->resource;
        $user = $coach->user;
        $gym = tenant()->gym();
        $seo = app(SeoService::class);
        $url = $gym ? $seo->url($gym, 'coach', $coach->slug) : null;

        $data = [
            'id' => $coach->id,
            'slug' => $coach->slug,
            'name' => $user?->name,
            'first_name' => $user?->first_name,
            'last_name' => $user?->last_name,
            'photo_url' => $user?->avatar_url,
            'headline' => self::headline($coach),
            'specialization' => $coach->specialization,
            'years_experience' => $coach->years_experience,
            'accepts_new_clients' => (bool) $coach->accepts_new_clients,
            'url' => $url,
        ];

        if (! $this->detailed) {
            $data['bio_excerpt'] = $coach->bio ? \Illuminate\Support\Str::limit(strip_tags((string) $coach->bio), 180) : null;

            return $data;
        }

        $showContact = self::showsContact($coach);

        return $data + [
            'bio' => $coach->bio,
            'certifications' => collect($coach->certifications ?? [])->map(fn ($c) => is_array($c)
                ? ['name' => $c['name'] ?? null, 'issuer' => $c['issuer'] ?? null, 'year' => $c['year'] ?? null]
                : ['name' => (string) $c, 'issuer' => null, 'year' => null])->values()->all(),
            'social_links' => collect($coach->social_links ?? [])->filter(fn ($v) => is_string($v) && $v !== '')->all() ?: (object) [],
            'contact' => $showContact ? ['email' => $user?->email, 'phone' => $user?->phone] : null,
            'programs' => $this->programs,
            'booking' => self::availabilitySummary($coach),
            'seo' => $gym ? $seo->build($gym, [
                'title' => $user?->name.($coach->specialization ? ' — '.$coach->specialization : ''),
                'description' => self::headline($coach) ?: $coach->bio,
                'canonical' => $url,
                'image' => $user?->avatar_url,
                'type' => 'profile',
                'schema' => $seo->personSchema($coach, $gym, $url),
            ]) : null,
        ];
    }

    /** Booking CTA summary derived from the coach's weekly availability (no personal calendar data). */
    public static function availabilitySummary(Coach $coach): array
    {
        $order = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
        $availability = is_array($coach->availability) ? $coach->availability : [];
        $days = [];
        $hours = 0.0;
        foreach ($order as $day) {
            $slots = $availability[$day] ?? [];
            if (! is_array($slots) || $slots === []) {
                continue;
            }
            $ranges = [];
            foreach ($slots as $slot) {
                if (is_array($slot) && count($slot) === 2 && preg_match('/^\d{2}:\d{2}$/', (string) $slot[0]) && preg_match('/^\d{2}:\d{2}$/', (string) $slot[1])) {
                    $ranges[] = ['from' => $slot[0], 'to' => $slot[1]];
                    [$h1, $m1] = array_map('intval', explode(':', $slot[0]));
                    [$h2, $m2] = array_map('intval', explode(':', $slot[1]));
                    $hours += max(0, ($h2 * 60 + $m2) - ($h1 * 60 + $m1)) / 60;
                }
            }
            if ($ranges) {
                $days[] = ['day' => $day, 'slots' => $ranges];
            }
        }

        return [
            'accepts_new_clients' => (bool) $coach->accepts_new_clients,
            'available_days' => array_column($days, 'day'),
            'weekly_hours' => round($hours, 1),
            'schedule' => $days,
            'can_book' => (bool) $coach->accepts_new_clients && $days !== [],
        ];
    }
}
