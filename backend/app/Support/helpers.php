<?php

use App\Services\Audit\AuditLogger;
use App\Services\Features\FeatureService;
use App\Services\Settings\SettingsService;
use App\Support\Tenancy\TenantContext;
use Illuminate\Database\Eloquent\Model;

if (! function_exists('tenant')) {
    function tenant(): TenantContext
    {
        return app(TenantContext::class);
    }
}

if (! function_exists('settings')) {
    /** settings() → service; settings('key', default) → value for the current gym. */
    function settings(?string $key = null, mixed $default = null): mixed
    {
        $service = app(SettingsService::class);

        return $key === null ? $service : $service->get($key, $default);
    }
}

if (! function_exists('features')) {
    function features(): FeatureService
    {
        return app(FeatureService::class);
    }
}

if (! function_exists('audit')) {
    function audit(string $action, ?Model $subject = null, array $meta = [], array $old = [], array $new = []): void
    {
        app(AuditLogger::class)->log($action, $subject, $old, $new, $meta);
    }
}
