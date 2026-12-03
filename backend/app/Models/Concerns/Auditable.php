<?php

namespace App\Models\Concerns;

use App\Services\Audit\AuditLogger;

/**
 * Records create/update/delete/restore events to audit_logs.
 * Excludes $hidden attributes, timestamps, and anything listed in $auditExclude.
 */
trait Auditable
{
    public static function bootAuditable(): void
    {
        static::created(fn ($model) => app(AuditLogger::class)->model('created', $model, [], $model->auditableAttributes($model->getAttributes())));

        static::updated(function ($model) {
            $changes = $model->auditableAttributes($model->getChanges());
            if (empty($changes)) {
                return;
            }
            $old = array_intersect_key($model->getOriginal(), $changes);
            app(AuditLogger::class)->model('updated', $model, $model->auditableAttributes($old), $changes);
        });

        static::deleted(fn ($model) => app(AuditLogger::class)->model(
            method_exists($model, 'isForceDeleting') && ! $model->isForceDeleting() ? 'deleted' : 'force_deleted',
            $model
        ));

        if (method_exists(static::class, 'restored')) {
            static::restored(fn ($model) => app(AuditLogger::class)->model('restored', $model));
        }
    }

    public function auditableAttributes(array $attributes): array
    {
        $exclude = array_merge(
            $this->getHidden(),
            ['created_at', 'updated_at', 'deleted_at', 'remember_token', 'password'],
            property_exists($this, 'auditExclude') ? $this->auditExclude : []
        );

        return array_diff_key($attributes, array_flip($exclude));
    }
}
