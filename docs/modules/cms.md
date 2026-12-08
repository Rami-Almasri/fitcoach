# M12 — CMS, public website, SEO, public coaches, program marketplace

Backend only. Routes: `backend/routes/api/v1/cms.php`. Seeder: `M12CmsSeeder`. Tests: `tests/Feature/Cms/`.

## Tenant resolution (public)
Public endpoints use `ResolvePublicGym` (exercise-library middleware, reused) + `RequirePublicGym` (mine):
`?gym={slug}` or `X-Gym-Slug`. Unknown / non-operational / missing gym → 404. Features: `cms` (website), `marketplace`.

## Tables
| Table | Notes |
|---|---|
| `cms_pages` | gym_id, slug (unique per gym), title (translatable), type `page|home|legal|landing`, template, status `draft|published|archived`, published_at, seo JSON (translatable values), show_in_nav, nav_location `header|footer|both`, nav_order, preview_token/expires, softDeletes |
| `cms_sections` | page_id, type, order, is_visible, data JSON (strict schema per type) |
| `faq_categories`, `faqs` | question/answer translatable, order, status `draft|published` |
| `blog_categories`, `blog_tags`, `blog_posts`, `blog_post_tag` | posts: markdown content (HTML stripped), seo, cover_media_id, status `draft|scheduled|published|archived`, reading_minutes (computed on save, 200 wpm), views_count, softDeletes |
| `contact_messages` | status `new|read|archived`, ip, user_agent |
| `coaches` (+additive) | `show_contact` bool, `headline` translatable JSON |
| `marketplace_listings` | coach_id, program_id (FK when `programs` exists at migrate time), slug, translatable title/description/target_audience, included_features `{en:[..],ar:[..]}`, price/currency, status `draft|pending_review|published|rejected|archived`, sales_count, rating_avg/count |
| `program_purchases` | reference, price snapshot, status `pending|paid|refunded`, payment_id, access_granted_at, program_assignment_id, `paid_key` (unique → one paid purchase per user+listing) |
| `program_reviews` | one per purchase (unique purchase_id), rating 1-5, status `pending|approved|rejected`, verified_purchase |
| `coach_payouts` | placeholder ledger: period, amount, status `pending|paid`, reference (admin-managed, no transfers) |

## Section types (SectionSchemaRegistry)
Strict: unknown keys → 422; every string tag-stripped; translatable fields accept `"text"` or `{"en","ar"}` (stored as a locale map).
`url` = `/relative`, `#anchor`, `https://`, `mailto:`, `tel:`. `media` = public media id of the gym.

| type | fields |
|---|---|
| hero | heading* T150, subheading T300, cta_label, cta_url, secondary_cta_label, secondary_cta_url, background_media_id, overlay 0..1, alignment left/center/right |
| text | heading, body* markdown ≤20000 |
| image | media_id*, alt, caption, link_url |
| video | heading, media_id \| video_url (https YouTube/Vimeo) — one required, poster_media_id, caption |
| cta | heading*, text, button_label*, button_url*, style primary/secondary/accent |
| features | heading, subheading, items* 1–12 {icon `[a-z0-9_-]`, title*, text} |
| pricing | heading, subheading, mode all_public/selected, plan_ids (required if selected) |
| testimonials | heading, items* 1–20 {name*, role, quote*, rating 1–5, avatar_media_id} |
| coaches | heading, subheading, mode, coach_ids, limit ≤24 |
| faq | heading, category_id, faq_ids, limit ≤50 |
| gallery | heading, items* 1–30 {media_id*, alt, caption} |
| stats | heading, items* 1–8 {value*, suffix, label*} |
| programs | heading, subheading, mode, listing_ids, limit ≤24 |
| contact | heading, text, show_form, show_map, show_hours, show_social |

`GET /admin/cms/section-types` returns this schema for the builder.

Public resolution: translatable → current locale; media → `<name>_url` + `<name>_thumbnail_url`;
pricing → `plans[]` (membership_plans is_public+is_active), coaches → `coaches[]`, faq → `faqs[]`, programs → `programs[]` (only if marketplace enabled), contact → `contact{}`.

## Endpoints
Public (`?gym=slug`):
| Method | Path | Notes |
|---|---|---|
| GET | /public/pages/{slug} | published only; `home` falls back to the type=home page; `?preview_token=` shows drafts |
| GET | /public/navigation | header/footer/legal links, social, contact, site SEO meta, modules |
| GET | /public/faqs | grouped by category + FAQPage JSON-LD |
| GET | /public/blog/posts | `?category=&tag=&search=&sort=&page=` (scheduled posts appear once published_at ≤ now) |
| GET | /public/blog/posts/{slug} | content (markdown), related (3), seo; increments views |
| GET | /public/blog/categories, /public/blog/tags | |
| POST | /public/contact | throttled 5/min/IP, honeypot field `website` (filled → 201, dropped), notifies Gym Owner role via `contact.received` |
| GET | /public/coaches, /public/coaches/{slug} | is_public + active; contact only when `show_contact` |
| GET | /public/programs, /public/programs/{slug}, /public/programs/{slug}/reviews | feature marketplace; approved reviews only |
| GET | /public/seo/sitemap.xml, /public/seo/robots.txt | pages, posts, coaches, programs, exercises (if table) |

Admin (`portal.admin` + `cms.manage`, feature cms): `/admin/cms/pages` CRUD (+ `restore`, `duplicate`, `sections/reorder {ids}`, `preview`), `/admin/cms/faqs` CRUD + `reorder`, `/admin/cms/faq-categories|blog-categories|blog-tags` CRUD (+reorder for categories), `/admin/cms/blog/posts` CRUD + restore, `/admin/cms/messages` list/show(marks read)/PATCH {status}/DELETE.
Admin marketplace (`cms.manage`, feature marketplace): `GET listings`, `POST listings/{id}/moderate {action: approve|reject, reason}`, `GET reviews`, `POST reviews/{id}/moderate`, `GET purchases`, `POST purchases/{id}/confirm` (manual payment → access), `POST purchases/{id}/refund`, `GET|POST payouts`, `PUT payouts/{id}`.
Coach (`portal.coach`): `GET|PUT /coach/public-profile {show_contact, headline}`; with `programs.create` + marketplace: `/coach/marketplace/listings` CRUD + `submit` + `archive`, `GET /coach/revenue?from=&to=`.
Player (`portal.player`, marketplace): `POST /player/marketplace/{listing}/purchase`, `GET /player/marketplace/purchases`, `POST /player/marketplace/purchases/{purchase}/review`.

## Marketplace flow
`purchase` → pending purchase. Free → paid immediately. If the billing gateway for the gym (`GatewayManager::forGym`) is not `manual` and available → an open invoice with an item `itemable_type=program_purchase` is created and `createCheckout()` returns `payment.checkout_url`. Otherwise `payment.mode=manual` with `reference` + `marketplace.manual_payment_instructions`.
Access is granted only on confirmation: `App\Listeners\Cms\GrantMarketplaceAccessOnPayment` on `PaymentCompleted` (payable `program_purchase`, or the payment's invoice contains a program_purchase item) or admin confirm. Then, if the listing has `program_id`, `App\Services\Training\ProgramAssignmentService::assign()` is called (arguments matched by type; failures logged, never block access).
Revenue: gross, `marketplace.platform_fee_percent` (default 15), net, by month, by listing, payouts, balance.

## SEO
Settings (config/fitcoach_settings.php): `seo.default_title`, `seo.default_description`, `seo.og_image`, `seo.google_site_verification`, `seo.indexing_enabled` (false → robots `Disallow: /`, empty sitemap, `noindex` everywhere).
Every public detail resource returns `seo {title, description, canonical, robots, og{title,description,image,type,url,site_name,locale}, twitter{}, schema}`. JSON-LD: home → Organization/HealthClub (+FAQPage as `@graph` when an FAQ section exists), coach → Person, post → Article, listing → Product (+AggregateRating), FAQ page → FAQPage.
Canonical URLs: gym `website` if set, else `FRONTEND_URL` + `?gym=slug`; path patterns in `config/fitcoach_cms.php`.

## Seed (M12CmsSeeder)
Always: `contact.received` templates (in_app + mail, en/ar); legal pages for every gym (terms, privacy, cancellation-policy, membership-terms, coaching-disclaimer — templates marked "review with your legal advisor", state the platform is not medical software; created only if missing). Demo: Iron House home (hero, stats, features, coaches, pricing, testimonials, faq, cta), about, services, contact; 10 FAQs in 3 categories; 4 blog posts, 3 categories, 5 tags; "12-Week Hypertrophy Blueprint" by Alex (linked to program by name) with 2 approved reviews.
New gyms: `App\Services\Cms\LegalPageTemplates::ensureFor($gym)` (provisioning may call it; otherwise re-run the seeder).

## Decisions
- No HTML is ever stored: markdown subset raw, tags stripped, `javascript:` / `data:` link targets neutralized; rendering is the frontend's job.
- Section rows are saved in one transaction with the page (`sections` array replaces the list; existing ids are updated).
- Payout records are bookkeeping only.
