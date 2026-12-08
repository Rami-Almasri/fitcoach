<?php

namespace App\Providers;

use App\Services\Audit\AuditLogger;
use App\Services\Features\FeatureService;
use App\Services\Settings\SettingsService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(TenantContext::class);
        $this->app->singleton(SettingsService::class);
        $this->app->singleton(FeatureService::class);
        $this->app->singleton(AuditLogger::class);
    }

    public function boot(): void
    {
        // Platform super admins pass every gate; regular users go through permissions + policies.
        Gate::before(fn ($user) => $user->is_super_admin ? true : null);

        // Lazy-loading violations: throw in tests (catch N+1 early), log elsewhere outside production.
        Model::preventLazyLoading(! $this->app->isProduction());
        Model::handleLazyLoadingViolationUsing(function (Model $model, string $relation) {
            if ($this->app->runningUnitTests()) {
                throw new \Illuminate\Database\LazyLoadingViolationException($model, $relation);
            }
            Log::warning('N+1 lazy load', ['model' => $model::class, 'relation' => $relation]);
        });

        Relation::enforceMorphMap([
            'user' => \App\Models\User::class,
            'gym' => \App\Models\Gym::class,
            'coach' => \App\Models\Coach::class,
            'player' => \App\Models\Player::class,
            'media' => \App\Models\Media::class,
            'role' => \App\Models\Role::class,
            'permission' => \App\Models\Permission::class,
            'setting' => \App\Models\Setting::class,
            'custom_field' => \App\Models\CustomField::class,
            'experience_level' => \App\Models\ExperienceLevel::class,
            'training_goal' => \App\Models\TrainingGoal::class,
            'player_goal' => \App\Models\PlayerGoal::class,
            'feature' => \App\Models\Feature::class,
            ...collect(config('morph', []))->collapse()->all(),
        ]);

        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(240)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('auth', fn (Request $request) => [
            Limit::perMinute(10)->by('auth:'.$request->ip()),
            Limit::perMinute(5)->by('auth-email:'.strtolower((string) $request->input('email'))),
        ]);
        RateLimiter::for('uploads', fn (Request $request) => Limit::perMinute(30)->by($request->user()?->id ?: $request->ip()));

        ResetPassword::createUrlUsing(fn ($user, string $token) => rtrim(config('app.frontend_url'), '/')
            .'/reset-password?token='.$token.'&email='.urlencode($user->email));
    }
}
