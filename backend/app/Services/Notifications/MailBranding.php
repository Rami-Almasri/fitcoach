<?php

namespace App\Services\Notifications;

use App\Models\Gym;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Branded e-mail rendering: gym logo/name/colors, support e-mail, sender name and RTL direction.
 * Sender name precedence: setting `email.sender_name` → gym branding `email_sender_name` → gym name → app name.
 */
class MailBranding
{
    public const RTL_LOCALES = ['ar', 'fa', 'he', 'ur'];

    public static function for(?int $gymId, ?string $locale = null): array
    {
        $locale ??= app()->getLocale();
        $gym = $gymId ? Gym::query()->find($gymId) : null;
        $b = $gym?->resolvedBranding() ?? [];
        $appName = (string) settings()->get('general.app_name', config('app.name'), $gymId);

        return [
            'locale' => $locale,
            'dir' => in_array($locale, self::RTL_LOCALES, true) ? 'rtl' : 'ltr',
            'app_name' => $b['app_name'] ?? $appName,
            'gym_name' => $gym?->name ?? $appName,
            'logo_url' => $gym?->fileUrl($gym->logo_path),
            'primary_color' => self::color($b['primary_color'] ?? null, '#1976d2'),
            'secondary_color' => self::color($b['secondary_color'] ?? null, '#263238'),
            'support_email' => $b['support_email'] ?? settings()->get('general.support_email', null, $gymId),
            'sender_name' => settings()->get('email.sender_name', null, $gymId) ?: ($b['email_sender_name'] ?? $appName),
        ];
    }

    /** Builds a MailMessage rendered with resources/views/mail/templated(.blade.php|-text.blade.php). */
    public static function message(array $branding, string $subject, string $body, ?string $actionUrl = null, ?string $actionText = null, array $extra = []): MailMessage
    {
        return (new MailMessage)
            ->subject($subject)
            ->from(config('mail.from.address'), $branding['sender_name'])
            ->view(['html' => 'mail.templated', 'text' => 'mail.templated-text'], array_merge([
                'branding' => $branding,
                'subject' => $subject,
                'body' => $body,
                'actionUrl' => $actionUrl,
                'actionText' => $actionText ?: $subject,
                'footer' => null,
            ], $extra));
    }

    public static function absoluteUrl(string $url): string
    {
        return preg_match('#^https?://#i', $url) ? $url : rtrim((string) config('app.frontend_url', config('app.url')), '/').'/'.ltrim($url, '/');
    }

    /** Only accept hex colors to keep inline CSS safe. */
    private static function color(?string $value, string $fallback): string
    {
        return $value && preg_match('/^#[0-9a-f]{3,8}$/i', $value) ? $value : $fallback;
    }
}
