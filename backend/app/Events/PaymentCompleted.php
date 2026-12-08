<?php

namespace App\Events;

use App\Models\Payment;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/** Domain event (contract shared across modules; dispatch after the DB transaction commits). */
class PaymentCompleted
{
    use Dispatchable, SerializesModels;

    public function __construct(public Payment $payment)
    {
    }
}
