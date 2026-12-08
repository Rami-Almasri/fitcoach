<?php

namespace App\Providers;

use App\Contracts\PushProvider;
use App\Models\User;
use App\Services\Notifications\MailBranding;
use App\Services\Notifications\NotificationService;
use App\Services\Push\FcmPushProvider;
use App\Services\Push\LogPushProvider;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Lang;
use Illuminate\Support\ServiceProvider;

/** Communication module wiring: push transport + template-driven password reset e-mail. */
class CommunicationServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(PushProvider::class, function () {
            return match (config('fitcoach_push.driver', 'log')) {
                'fcm' => new FcmPushProvider(config('fitcoach_push.fcm.project_id'), config('fitcoach_push.fcm.credentials')),
                default => new LogPushProvider,
            };
        });
    }

    public function boot(): void
    {
        // Password reset keeps Laravel's broker/token flow; the e-mail text comes from the `password.reset`
        // template (gym override → platform) when one exists, otherwise Laravel's default wording is used.
        ResetPassword::toMailUsing(function ($notifiable, string $token) {
            $url = ResetPassword::$createUrlCallback
                ? call_user_func(ResetPassword::$createUrlCallback, $notifiable, $token)
                : url(route('password.reset', ['token' => $token, 'email' => $notifiable->getEmailForPasswordReset()], false));
            $expire = (int) config('auth.passwords.'.config('auth.defaults.passwords').'.expire', 60);
            $gymId = $notifiable instanceof User ? $notifiable->gym_id : null;
            $locale = $notifiable->locale ?? config('app.locale');
            $branding = MailBranding::for($gymId, $locale);

            $template = app(NotificationService::class)->templatesFor('password.reset', $gymId)->get('mail');
            if ($template) {
                $vars = [
                    'name' => $notifiable->name ?? '',
                    'reset_url' => $url,
                    'expire_minutes' => (string) $expire,
                    'recipient_name' => $notifiable->name ?? '',
                    'gym_name' => $branding['gym_name'],
                    'app_name' => $branding['app_name'],
                ];
                $title = NotificationService::render($template->getTranslation('title', $locale), $vars, false);
                $body = NotificationService::render($template->getTranslation('body', $locale), $vars, false);

                return MailBranding::message($branding, $title, $body, $url, $title);
            }

            // Fallback: Laravel's default copy (same strings as ResetPassword::buildMailMessage), branded layout.
            return (new MailMessage)
                ->subject(Lang::get('Reset Password Notification'))
                ->line(Lang::get('You are receiving this email because we received a password reset request for your account.'))
                ->action(Lang::get('Reset Password'), $url)
                ->line(Lang::get('This password reset link will expire in :count minutes.', ['count' => $expire]))
                ->line(Lang::get('If you did not request a password reset, no further action is required.'));
        });
    }
}
