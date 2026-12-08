<?php

// Morph aliases for the billing + gamification modules (merged in AppServiceProvider).
return [
    'membership_plan' => \App\Models\MembershipPlan::class,
    'membership' => \App\Models\Membership::class,
    'invoice' => \App\Models\Invoice::class,
    'invoice_item' => \App\Models\InvoiceItem::class,
    'payment' => \App\Models\Payment::class,
    'refund' => \App\Models\Refund::class,
    'coupon' => \App\Models\Coupon::class,
    'platform_plan' => \App\Models\PlatformPlan::class,
    'gym_subscription' => \App\Models\GymSubscription::class,
    'point_rule' => \App\Models\PointRule::class,
    'level' => \App\Models\Level::class,
    'badge' => \App\Models\Badge::class,
    'challenge' => \App\Models\Challenge::class,
    'leaderboard' => \App\Models\Leaderboard::class,
];
