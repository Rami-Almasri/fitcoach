<?php

namespace App\Models;

use App\Models\Concerns\BelongsToGym;
use Illuminate\Database\Eloquent\Model;

class ContactMessage extends Model
{
    use BelongsToGym;

    public const STATUSES = ['new', 'read', 'archived'];

    protected $fillable = ['gym_id', 'name', 'email', 'phone', 'subject', 'message', 'status', 'ip', 'user_agent', 'read_at'];

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }
}
