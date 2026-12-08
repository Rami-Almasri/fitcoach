<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Page section. Tenant isolation comes from its parent page (always queried through CmsPage). */
class CmsSection extends Model
{
    protected $fillable = ['page_id', 'type', 'order', 'is_visible', 'data'];

    protected function casts(): array
    {
        return ['data' => 'array', 'is_visible' => 'boolean', 'order' => 'integer'];
    }

    public function page(): BelongsTo
    {
        return $this->belongsTo(CmsPage::class, 'page_id');
    }
}
