<?php

use App\Http\Controllers\Api\V1\Admin\BillingReportController;
use App\Http\Controllers\Api\V1\Admin\CouponController;
use App\Http\Controllers\Api\V1\Admin\InvoiceController;
use App\Http\Controllers\Api\V1\Admin\MembershipController;
use App\Http\Controllers\Api\V1\Admin\MembershipPlanController;
use App\Http\Controllers\Api\V1\Admin\PaymentController;
use App\Http\Controllers\Api\V1\Admin\PlatformPlanController;
use App\Http\Controllers\Api\V1\Player\PlayerMembershipController;
use App\Http\Controllers\Api\V1\Public\PublicMembershipPlanController;
use App\Http\Controllers\Api\V1\Public\WebhookController;
use App\Http\Controllers\Api\V1\Shared\CouponValidationController;
use Illuminate\Support\Facades\Route;

/*
| Billing module (memberships, payments, invoices, coupons, webhooks, SaaS platform billing).
| Controllers resolve ids themselves (tenant-scoped findOrFail) — no implicit route-model binding.
*/

// ---- Public ----
Route::get('public/membership-plans', PublicMembershipPlanController::class);
Route::post('webhooks/{provider}', WebhookController::class)
    ->where('provider', '[a-z]+')->middleware('throttle:webhooks');

Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    // ---- SaaS platform billing (super admin only; checked in controller/request) ----
    Route::prefix('admin')->group(function () {
        Route::get('platform-plans', [PlatformPlanController::class, 'index']);
        Route::post('platform-plans', [PlatformPlanController::class, 'store']);
        Route::get('platform-plans/{id}', [PlatformPlanController::class, 'show'])->whereNumber('id');
        Route::put('platform-plans/{id}', [PlatformPlanController::class, 'update'])->whereNumber('id');
        Route::delete('platform-plans/{id}', [PlatformPlanController::class, 'destroy'])->whereNumber('id');
        Route::get('gyms/{gym}/subscription', [PlatformPlanController::class, 'showSubscription'])->whereNumber('gym');
        Route::put('gyms/{gym}/subscription', [PlatformPlanController::class, 'updateSubscription'])->whereNumber('gym');
    });

    // ---- Gym admin ----
    Route::prefix('admin')->middleware(['permission:portal.admin', 'feature:payments'])->group(function () {
        Route::middleware('permission:memberships.manage')->group(function () {
            Route::post('membership-plans/reorder', [MembershipPlanController::class, 'reorder']);
            Route::post('membership-plans', [MembershipPlanController::class, 'store']);
            Route::put('membership-plans/{id}', [MembershipPlanController::class, 'update'])->whereNumber('id');
            Route::delete('membership-plans/{id}', [MembershipPlanController::class, 'destroy'])->whereNumber('id');
            Route::post('membership-plans/{id}/restore', [MembershipPlanController::class, 'restore'])->whereNumber('id');

            Route::post('memberships', [MembershipController::class, 'store']);
            Route::post('memberships/{id}/change-plan', [MembershipController::class, 'changePlan'])->whereNumber('id');
            Route::post('memberships/{id}/pause', [MembershipController::class, 'pause'])->whereNumber('id');
            Route::post('memberships/{id}/resume', [MembershipController::class, 'resume'])->whereNumber('id');
            Route::post('memberships/{id}/cancel', [MembershipController::class, 'cancel'])->whereNumber('id');
            Route::post('memberships/{id}/renew', [MembershipController::class, 'renew'])->whereNumber('id');
            Route::post('memberships/{id}/extend', [MembershipController::class, 'extend'])->whereNumber('id');
        });
        Route::middleware('permission:memberships.view')->group(function () {
            Route::get('membership-plans', [MembershipPlanController::class, 'index']);
            Route::get('membership-plans/{id}', [MembershipPlanController::class, 'show'])->whereNumber('id');
            Route::get('memberships', [MembershipController::class, 'index']);
            Route::get('memberships/{id}', [MembershipController::class, 'show'])->whereNumber('id');
        });

        Route::middleware('permission:payments.view')->group(function () {
            Route::get('payments', [PaymentController::class, 'index']);
            Route::get('payments/{id}', [PaymentController::class, 'show'])->whereNumber('id');
            Route::get('invoices', [InvoiceController::class, 'index']);
            Route::get('invoices/{id}', [InvoiceController::class, 'show'])->whereNumber('id');
            Route::get('invoices/{id}/print', [InvoiceController::class, 'print'])->whereNumber('id');
        });
        Route::post('payments/{id}/refund', [PaymentController::class, 'refund'])->whereNumber('id')->middleware('permission:payments.refund');
        Route::post('invoices/{id}/payments', [InvoiceController::class, 'recordPayment'])->whereNumber('id')->middleware('permission:payments.record');

        Route::middleware('permission:invoices.manage')->group(function () {
            Route::post('invoices', [InvoiceController::class, 'store']);
            Route::put('invoices/{id}', [InvoiceController::class, 'update'])->whereNumber('id');
            Route::delete('invoices/{id}', [InvoiceController::class, 'destroy'])->whereNumber('id');
            Route::post('invoices/{id}/finalize', [InvoiceController::class, 'finalize'])->whereNumber('id');
            Route::post('invoices/{id}/void', [InvoiceController::class, 'void'])->whereNumber('id');
            Route::post('invoices/{id}/uncollectible', [InvoiceController::class, 'uncollectible'])->whereNumber('id');
        });

        Route::middleware('permission:coupons.manage')->group(function () {
            Route::get('coupons', [CouponController::class, 'index']);
            Route::post('coupons', [CouponController::class, 'store']);
            Route::get('coupons/{id}', [CouponController::class, 'show'])->whereNumber('id');
            Route::put('coupons/{id}', [CouponController::class, 'update'])->whereNumber('id');
            Route::delete('coupons/{id}', [CouponController::class, 'destroy'])->whereNumber('id');
        });

        Route::middleware('permission:reports.view')->group(function () {
            Route::get('reports/revenue', [BillingReportController::class, 'revenue']);
            Route::get('reports/memberships', [BillingReportController::class, 'memberships']);
            Route::get('billing/summary', [BillingReportController::class, 'summary']);
        });
        Route::get('reports/payments/export', [PaymentController::class, 'export'])->middleware('permission:reports.export');
    });

    // ---- Shared ----
    Route::post('coupons/validate', CouponValidationController::class)->middleware(['feature:payments', 'throttle:30,1']);

    // ---- Player ----
    Route::prefix('player')->middleware(['permission:portal.player', 'feature:payments'])->group(function () {
        Route::get('membership', [PlayerMembershipController::class, 'show']);
        Route::post('membership/cancel', [PlayerMembershipController::class, 'cancel']);
        Route::post('checkout', [PlayerMembershipController::class, 'checkout'])->middleware('throttle:10,1');
        Route::get('invoices', [PlayerMembershipController::class, 'invoices']);
        Route::get('invoices/{id}', [PlayerMembershipController::class, 'invoice'])->whereNumber('id');
        Route::get('invoices/{id}/print', [PlayerMembershipController::class, 'printInvoice'])->whereNumber('id');
    });
});
