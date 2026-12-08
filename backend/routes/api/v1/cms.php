<?php

use App\Http\Controllers\Api\V1\Admin\Cms\BlogPostController;
use App\Http\Controllers\Api\V1\Admin\Cms\ContactMessageController;
use App\Http\Controllers\Api\V1\Admin\Cms\FaqController;
use App\Http\Controllers\Api\V1\Admin\Cms\MarketplaceAdminController;
use App\Http\Controllers\Api\V1\Admin\Cms\PageController;
use App\Http\Controllers\Api\V1\Admin\Cms\TaxonomyController;
use App\Http\Controllers\Api\V1\Coach\Cms\CoachMarketplaceController;
use App\Http\Controllers\Api\V1\Coach\Cms\MarketplaceListingController;
use App\Http\Controllers\Api\V1\Player\Cms\MarketplacePurchaseController;
use App\Http\Controllers\Api\V1\Public\ApiDocsController;
use App\Http\Controllers\Api\V1\Public\BlogController;
use App\Http\Controllers\Api\V1\Public\CmsController;
use App\Http\Controllers\Api\V1\Public\CoachProfileController;
use App\Http\Controllers\Api\V1\Public\ContactController;
use App\Http\Controllers\Api\V1\Public\MarketplaceController;
use App\Http\Controllers\Api\V1\Public\SeoController;
use App\Http\Middleware\RequirePublicGym;
use App\Http\Middleware\ResolvePublicGym;
use Illuminate\Support\Facades\Route;

/*
| CMS & public website, SEO, public coach profiles, program marketplace (M12).
| Public routes resolve the gym from ?gym={slug} or X-Gym-Slug (ResolvePublicGym) and require one (RequirePublicGym).
*/

// ---------------- Public ----------------
Route::prefix('public')->middleware([ResolvePublicGym::class, RequirePublicGym::class])->group(function () {
    Route::middleware('feature:cms')->group(function () {
        Route::get('pages/{slug}', [CmsController::class, 'page'])->where('slug', '[a-z0-9-]+');
        Route::get('navigation', [CmsController::class, 'navigation']);
        Route::get('faqs', [CmsController::class, 'faqs']);

        Route::get('blog/posts', [BlogController::class, 'index']);
        Route::get('blog/posts/{slug}', [BlogController::class, 'show'])->where('slug', '[a-z0-9-]+');
        Route::get('blog/categories', [BlogController::class, 'categories']);
        Route::get('blog/tags', [BlogController::class, 'tags']);

        Route::post('contact', [ContactController::class, 'store'])
            ->middleware('throttle:'.config('fitcoach_cms.contact_throttle_per_minute', 5).',1');

        Route::get('coaches', [CoachProfileController::class, 'index']);
        Route::get('coaches/{slug}', [CoachProfileController::class, 'show'])->where('slug', '[a-z0-9-]+');
    });

    Route::get('seo/sitemap.xml', [SeoController::class, 'sitemap']);
    Route::get('seo/robots.txt', [SeoController::class, 'robots']);

    Route::middleware('feature:marketplace')->group(function () {
        Route::get('programs', [MarketplaceController::class, 'index']);
        Route::get('programs/{slug}', [MarketplaceController::class, 'show'])->where('slug', '[a-z0-9-]+');
        Route::get('programs/{slug}/reviews', [MarketplaceController::class, 'reviews'])->where('slug', '[a-z0-9-]+');
    });
});

// ---------------- API documentation ----------------
Route::get('docs/openapi.json', ApiDocsController::class)
    ->middleware(app()->isProduction() ? ['auth:sanctum'] : []);

Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    // ---------------- Admin ----------------
    Route::prefix('admin')->middleware('permission:portal.admin')->group(function () {
        Route::prefix('cms')->middleware(['feature:cms', 'permission:cms.manage'])->group(function () {
            Route::get('section-types', [PageController::class, 'sectionTypes']);
            Route::post('pages/{page}/restore', [PageController::class, 'restore'])->whereNumber('page');
            Route::post('pages/{page}/duplicate', [PageController::class, 'duplicate']);
            Route::post('pages/{page}/sections/reorder', [PageController::class, 'reorderSections']);
            Route::get('pages/{page}/preview', [PageController::class, 'preview']);
            Route::apiResource('pages', PageController::class);

            Route::post('faqs/reorder', [FaqController::class, 'reorder']);
            Route::apiResource('faqs', FaqController::class);

            foreach (['faq-categories' => 'faq_category', 'blog-categories' => 'blog_category', 'blog-tags' => 'blog_tag'] as $uri => $taxonomy) {
                Route::get($uri, [TaxonomyController::class, 'index'])->defaults('taxonomy', $taxonomy);
                Route::post($uri, [TaxonomyController::class, 'store'])->defaults('taxonomy', $taxonomy);
                Route::post("{$uri}/reorder", [TaxonomyController::class, 'reorder'])->defaults('taxonomy', $taxonomy);
                Route::get("{$uri}/{id}", [TaxonomyController::class, 'show'])->whereNumber('id')->defaults('taxonomy', $taxonomy);
                Route::put("{$uri}/{id}", [TaxonomyController::class, 'update'])->whereNumber('id')->defaults('taxonomy', $taxonomy);
                Route::delete("{$uri}/{id}", [TaxonomyController::class, 'destroy'])->whereNumber('id')->defaults('taxonomy', $taxonomy);
            }

            Route::post('blog/posts/{post}/restore', [BlogPostController::class, 'restore'])->whereNumber('post');
            Route::apiResource('blog/posts', BlogPostController::class)->parameters(['posts' => 'post']);

            Route::get('messages', [ContactMessageController::class, 'index']);
            Route::get('messages/{message}', [ContactMessageController::class, 'show']);
            Route::patch('messages/{message}', [ContactMessageController::class, 'update']);
            Route::delete('messages/{message}', [ContactMessageController::class, 'destroy']);
        });

        Route::prefix('marketplace')->middleware(['feature:marketplace', 'permission:cms.manage'])->group(function () {
            Route::get('listings', [MarketplaceAdminController::class, 'listings']);
            Route::post('listings/{listing}/moderate', [MarketplaceAdminController::class, 'moderateListing']);
            Route::get('reviews', [MarketplaceAdminController::class, 'reviews']);
            Route::post('reviews/{review}/moderate', [MarketplaceAdminController::class, 'moderateReview']);
            Route::get('purchases', [MarketplaceAdminController::class, 'purchases']);
            Route::post('purchases/{purchase}/confirm', [MarketplaceAdminController::class, 'confirmPurchase']);
            Route::post('purchases/{purchase}/refund', [MarketplaceAdminController::class, 'refundPurchase']);
            Route::get('payouts', [MarketplaceAdminController::class, 'payouts']);
            Route::post('payouts', [MarketplaceAdminController::class, 'storePayout']);
            Route::put('payouts/{payout}', [MarketplaceAdminController::class, 'updatePayout']);
        });
    });

    // ---------------- Coach ----------------
    Route::prefix('coach')->middleware('permission:portal.coach')->group(function () {
        Route::get('public-profile', [CoachMarketplaceController::class, 'showProfile']);
        Route::put('public-profile', [CoachMarketplaceController::class, 'updateProfile']);

        Route::middleware(['feature:marketplace', 'permission:programs.create'])->group(function () {
            Route::get('revenue', [CoachMarketplaceController::class, 'revenue']);
            Route::post('marketplace/listings/{listing}/submit', [MarketplaceListingController::class, 'submit']);
            Route::post('marketplace/listings/{listing}/archive', [MarketplaceListingController::class, 'archive']);
            Route::apiResource('marketplace/listings', MarketplaceListingController::class);
        });
    });

    // ---------------- Player ----------------
    Route::prefix('player/marketplace')->middleware(['permission:portal.player', 'feature:marketplace'])->group(function () {
        Route::get('purchases', [MarketplacePurchaseController::class, 'index']);
        Route::post('purchases/{purchase}/review', [MarketplacePurchaseController::class, 'review']);
        Route::post('{listing}/purchase', [MarketplacePurchaseController::class, 'purchase'])->whereNumber('listing')->middleware('throttle:20,1');
    });
});
