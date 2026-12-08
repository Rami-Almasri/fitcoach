<?php

namespace Tests\Feature\Billing;

use App\Models\Invoice;
use App\Models\Payment;
use App\Services\Billing\InvoiceService;
use Tests\TestCase;

class BillingPaymentTest extends TestCase
{
    use BillingHelpers;

    public function test_manual_payment_is_idempotent(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $invoice = $this->assign($gym, $player, $this->plan($gym), 'pending')['invoice'];
        $this->actingAsUser($this->adminOf($gym));

        $headers = ['Idempotency-Key' => 'pay-123456789'];
        $first = $this->withHeaders($headers)->postJson("/api/v1/admin/invoices/{$invoice->id}/payments", ['method' => 'cash', 'amount' => 40])
            ->assertCreated()->assertJsonPath('data.replayed', false);
        $second = $this->withHeaders($headers)->postJson("/api/v1/admin/invoices/{$invoice->id}/payments", ['method' => 'cash', 'amount' => 40])
            ->assertOk()->assertJsonPath('data.replayed', true);

        $this->assertSame($first->json('data.payment.id'), $second->json('data.payment.id'));
        $this->assertSame(1, Payment::withoutGymScope()->count());
        $this->assertEquals(40, $this->inGym($gym, fn () => (float) Invoice::find($invoice->id)->amount_paid));
    }

    public function test_payment_cannot_exceed_balance(): void
    {
        $gym = $this->makeGym();
        $invoice = $this->assign($gym, $this->playerOf($gym), $this->plan($gym), 'pending')['invoice'];
        $this->actingAsUser($this->adminOf($gym));
        $this->postJson("/api/v1/admin/invoices/{$invoice->id}/payments", ['method' => 'cash', 'amount' => 500])
            ->assertStatus(422)->assertJsonValidationErrors('amount');
    }

    public function test_refund_limits_and_partial_refunds(): void
    {
        $gym = $this->makeGym();
        $payment = $this->assign($gym, $this->playerOf($gym), $this->plan($gym))['payment'];
        $this->actingAsUser($this->adminOf($gym));

        $this->postJson("/api/v1/admin/payments/{$payment->id}/refund", ['amount' => 30, 'reason' => 'partial'])
            ->assertOk()->assertJsonPath('data.status', 'partially_refunded')->assertJsonPath('data.refundable', 70);
        $this->postJson("/api/v1/admin/payments/{$payment->id}/refund", ['amount' => 71])->assertStatus(422);
        $this->postJson("/api/v1/admin/payments/{$payment->id}/refund", ['amount' => 70])->assertOk()->assertJsonPath('data.status', 'refunded');
        $this->postJson("/api/v1/admin/payments/{$payment->id}/refund", ['amount' => 1])->assertStatus(422);
    }

    public function test_refund_requires_permission(): void
    {
        $gym = $this->makeGym();
        $payment = $this->assign($gym, $this->playerOf($gym), $this->plan($gym))['payment'];
        $this->actingAsUser($this->userWithRole($gym, 'Receptionist'));
        $this->postJson("/api/v1/admin/payments/{$payment->id}/refund", ['amount' => 10])->assertStatus(403);
    }

    public function test_invoice_numbers_are_sequential_per_gym(): void
    {
        $gymA = $this->makeGym();
        $gymB = $this->makeGym();
        settings()->set('payments.invoice_prefix', 'IH-', $gymA->id);
        $service = app(InvoiceService::class);
        $make = fn ($gym) => $this->inGym($gym, fn () => $service->create(['items' => [['description' => 'X', 'quantity' => 1, 'unit_price' => 10]], 'status' => 'open'])->number);

        $this->assertSame('IH-00001', $make($gymA));
        $this->assertSame('IH-00002', $make($gymA));
        $this->assertSame('INV-00001', $make($gymB));
        $this->assertSame('IH-00003', $make($gymA));
    }

    public function test_invoice_crud_and_transitions(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $this->actingAsUser($this->adminOf($gym));

        $id = $this->postJson('/api/v1/admin/invoices', [
            'player_id' => $player->player->id,
            'items' => [['description' => 'PT session', 'quantity' => 2, 'unit_price' => 50]],
        ])->assertCreated()->assertJsonPath('data.status', 'draft')->assertJsonPath('data.total', 100)->json('data.id');

        $this->putJson("/api/v1/admin/invoices/{$id}", ['items' => [['description' => 'PT', 'quantity' => 3, 'unit_price' => 50]]])
            ->assertOk()->assertJsonPath('data.total', 150);
        $this->postJson("/api/v1/admin/invoices/{$id}/finalize")->assertOk()->assertJsonPath('data.status', 'open')->assertJsonPath('data.number', 'INV-00001');
        $this->putJson("/api/v1/admin/invoices/{$id}", ['notes' => 'x'])->assertStatus(422);
        $this->get("/api/v1/admin/invoices/{$id}/print")->assertOk()->assertSee('INV-00001');
        $this->postJson("/api/v1/admin/invoices/{$id}/void")->assertOk()->assertJsonPath('data.status', 'void');
        $this->postJson("/api/v1/admin/invoices/{$id}/payments", ['method' => 'cash'])->assertStatus(422);
    }

    public function test_player_sees_only_own_invoices(): void
    {
        $gym = $this->makeGym();
        $me = $this->playerOf($gym);
        $other = $this->playerOf($gym);
        $plan = $this->plan($gym);
        $mine = $this->assign($gym, $me, $plan)['invoice'];
        $theirs = $this->assign($gym, $other, $plan)['invoice'];
        $this->actingAsUser($me);

        $this->getJson('/api/v1/player/invoices')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.id', $mine->id);
        $this->getJson("/api/v1/player/invoices/{$mine->id}")->assertOk();
        $this->getJson("/api/v1/player/invoices/{$theirs->id}")->assertStatus(404);
    }

    public function test_payments_list_tenant_isolation_and_export(): void
    {
        $gymA = $this->makeGym();
        $gymB = $this->makeGym();
        $this->assign($gymA, $this->playerOf($gymA), $this->plan($gymA));
        $other = $this->assign($gymB, $this->playerOf($gymB), $this->plan($gymB))['payment'];
        $this->actingAsUser($this->adminOf($gymA));

        $this->getJson('/api/v1/admin/payments?filter[status]=succeeded')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("/api/v1/admin/payments/{$other->id}")->assertStatus(404);
        $csv = $this->get('/api/v1/admin/reports/payments/export')->assertOk()->streamedContent();
        $this->assertStringContainsString('amount', $csv);
        $this->getJson('/api/v1/admin/reports/revenue?group=month')->assertOk()->assertJsonPath('data.totals.gross', 100);
        $this->getJson('/api/v1/admin/reports/memberships')->assertOk()->assertJsonPath('data.active', 1);
        $this->getJson('/api/v1/admin/billing/summary')->assertOk()->assertJsonPath('data.active_memberships', 1);
    }
}
