<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = ['gym_id', 'group', 'key', 'type', 'value'];
}
