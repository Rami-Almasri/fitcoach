<?php

namespace Tests\Feature\Cms;

use App\Events\PaymentCompleted;
use App\Listeners\Cms\GrantMarketplaceAccessOnPayment;
use App\Models\Payment;
use App\Models\ProgramPurchase;
use Tests\TestCase;

class CmsMarketplaceTest extends TestCase
{
    use CmsTestHelpers;

    private function publishedListing($gym, $coachUser, $admin, array $overrides = []): int
    {
        $this->actingAsUser($coachUser);
        $id = $this->postJson('/api/v1/coach/marketplace/listings', array_merge([
            'title' => ['en' => 'Strength Blueprint'], 'slug' => 'strength-blueprint', 'description' => 'Twelve weeks.',
            'price' => 49, 'duration_weeks' => 12, 'difficulty' => 'intermediate',
            'included_features' => ['en' => ['48 workouts', '<b>Deloads</b>']],
        ], $overrides))->assertCreated()->assertJsonPath('data.status', 'draft')->json('data.id');
        $this->postJson("/api/v1/coach/marketplace/listings/{$id}/submit")->assertOk()->assertJsonPath('data.status', 'pending_review');

        $this->actingAsUser($admin)->postJson("/api/v1/admin/marketplace/listings/{$id}/moderate", ['action' => 'approve'])
            ->assertOk()->assertJsonPath('data.status', 'published');

        return $id;
    }

    public function test_feature_flag_blocks_marketplace(): void
    {
        $gym = $this->makeGym();
        $this->getJson($this->pub('programs', $gym))->assertStatus(403);
        $this->actingAsUser($this->coachOf($gym))->getJson('/api/v1/coach/marketplace/listings')->assertStatus(403);
    }

    public function test_listing_lifecycle_purchase_review_and_moderation(): void
    {
        $gym = $this->makeGym();
        $this->enable($gym, ['marketplace']);
        $coach = $this->coachOf($gym);
        $admin = $this->adminOf($gym);
        $buyer = $this->playerOf($gym, $coach);
        $other = $this->playerOf($gym);

        // Draft is not public.
        $this->actingAsUser($coach)->postJson('/api/v1/coach/marketplace/listings', ['title' => 'Draft', 'slug' => 'draft-l', 'price' => 10])->assertCreated();
        $this->getJson($this->pub('programs/draft-l', $gym))->assertStatus(404);

        $id = $this->publishedListing($gym, $coach, $admin);
        $this->getJson($this->pub('programs', $gym))->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($this->pub('programs/strength-blueprint', $gym))->assertOk()
            ->assertJsonPath('data.included_features', ['48 workouts', 'Deloads'])
            ->assertJsonPath('data.seo.schema.@type', 'Product');

        // Published listing can't be edited by coach; another coach can't see it.
        $this->actingAsUser($coach)->putJson("/api/v1/coach/marketplace/listings/{$id}", ['price' => 1])->assertStatus(422);
        $this->actingAsUser($this->coachOf($gym))->getJson("/api/v1/coach/marketplace/listings/{$id}")->assertStatus(404);

        // Purchase (manual payment) → pending, no access, can't review yet.
        $res = $this->actingAsUser($buyer)->postJson("/api/v1/player/marketplace/{$id}/purchase")->assertCreated();
        $res->assertJsonPath('data.payment.mode', 'manual')->assertJsonPath('data.purchase.status', 'pending')->assertJsonPath('data.purchase.has_access', false);
        $purchaseId = $res->json('data.purchase.id');
        $this->postJson("/api/v1/player/marketplace/purchases/{$purchaseId}/review", ['rating' => 5])->assertStatus(403);

        // Someone else can't review this purchase.
        $this->actingAsUser($other)->postJson("/api/v1/player/marketplace/purchases/{$purchaseId}/review", ['rating' => 5])->assertStatus(404);

        // Admin confirms the manual payment → access.
        $this->actingAsUser($admin)->postJson("/api/v1/admin/marketplace/purchases/{$purchaseId}/confirm")->assertOk()
            ->assertJsonPath('data.status', 'paid')->assertJsonPath('data.has_access', true);
        $this->actingAsUser($buyer)->postJson("/api/v1/player/marketplace/{$id}/purchase")->assertStatus(422);

        // Review → pending → invisible until approved.
        $reviewId = $this->postJson("/api/v1/player/marketplace/purchases/{$purchaseId}/review", ['rating' => 4, 'title' => 'Great', 'body' => '<i>Solid</i>'])
            ->assertCreated()->assertJsonPath('data.status', 'pending')->assertJsonPath('data.body', 'Solid')->json('data.id');
        $this->postJson("/api/v1/player/marketplace/purchases/{$purchaseId}/review", ['rating' => 5])->assertStatus(422);
        $this->getJson($this->pub('programs/strength-blueprint', $gym))->assertJsonCount(0, 'data.reviews');

        $this->actingAsUser($admin)->postJson("/api/v1/admin/marketplace/reviews/{$reviewId}/moderate", ['action' => 'approve'])->assertOk();
        $this->getJson($this->pub('programs/strength-blueprint', $gym))->assertJsonCount(1, 'data.reviews')
            ->assertJsonPath('data.rating_count', 1)->assertJsonPath('data.rating_avg', 4)->assertJsonPath('data.sales_count', 1);

        // Coach revenue.
        settings()->set('marketplace.platform_fee_percent', 20, $gym->id);
        $this->actingAsUser($coach)->getJson('/api/v1/coach/revenue')->assertOk()
            ->assertJsonPath('data.gross', 49)->assertJsonPath('data.platform_fee', 9.8)->assertJsonPath('data.net', 39.2);

        // Other tenant can't see it.
        $this->getJson($this->pub('programs/strength-blueprint', $this->makeGym()))->assertStatus(403);
    }

    public function test_payment_completed_event_grants_access_and_free_listing_is_instant(): void
    {
        $gym = $this->makeGym();
        $this->enable($gym, ['marketplace']);
        $coach = $this->coachOf($gym);
        $admin = $this->adminOf($gym);
        $buyer = $this->playerOf($gym, $coach);

        $id = $this->publishedListing($gym, $coach, $admin);
        $purchaseId = $this->actingAsUser($buyer)->postJson("/api/v1/player/marketplace/{$id}/purchase")->json('data.purchase.id');

        $payment = new Payment();
        $payment->forceFill(['id' => 777, 'payable_type' => 'program_purchase', 'payable_id' => $purchaseId]);
        app(GrantMarketplaceAccessOnPayment::class)->handle(new PaymentCompleted($payment));
        $purchase = ProgramPurchase::withoutGymScope()->find($purchaseId);
        $this->assertSame('paid', $purchase->status);
        $this->assertSame(777, (int) $purchase->payment_id);
        $this->assertNotNull($purchase->access_granted_at);

        $freeId = $this->publishedListing($gym, $coach, $admin, ['slug' => 'free-plan', 'price' => 0]);
        $this->actingAsUser($buyer)->postJson("/api/v1/player/marketplace/{$freeId}/purchase")->assertCreated()
            ->assertJsonPath('data.payment.mode', 'free')->assertJsonPath('data.purchase.has_access', true);
    }
}
