<?php

namespace App\Events;

use App\Models\ProgramAssignment;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/** Domain event (contract shared across modules; dispatch after the DB transaction commits). */
class ProgramAssigned
{
    use Dispatchable, SerializesModels;

    public function __construct(public ProgramAssignment $assignment)
    {
    }
}
