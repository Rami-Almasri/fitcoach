# Deployment

This guide deploys FitCoach to a Linux server: PHP-FPM and Nginx for the API, static hosting for the SPA, MySQL or MariaDB, a supervised queue worker, and cron for the scheduler. Adapt it to containers or a PaaS as needed. The moving parts are the same.

- [Topology](#topology)
- [Server requirements](#server-requirements)
- [Backend install](#backend-install)
- [Environment variables](#environment-variables)
- [Nginx and PHP-FPM](#nginx-and-php-fpm)
- [Build and serve the SPA](#build-and-serve-the-spa)
- [Queue worker (supervisor)](#queue-worker-supervisor)
- [Scheduler (cron)](#scheduler-cron)
- [Storage](#storage)
- [Caching and optimisation](#caching-and-optimisation)
- [First super admin](#first-super-admin)
- [Stripe](#stripe)
- [Backups and restore](#backups-and-restore)
- [Monitoring](#monitoring)
- [Production checklist](#production-checklist)
- [Upgrades](#upgrades)
- [Scaling notes](#scaling-notes)

---

## Topology

```
                         ┌─────────────────────────────┐
  https://app.example.com│ Nginx: SPA (frontend/dist)  │  static files, SPA fallback → index.html
                         └─────────────────────────────┘
  https://api.example.com┌─────────────────────────────┐
                         │ Nginx → PHP-FPM (backend)   │  /api/v1/*, /api-docs.html, /storage/*
                         └──────────────┬──────────────┘
                     ┌──────────────────┼──────────────────┐
                 MySQL/MariaDB     Redis (optional)    supervisor: queue:work
                                                       cron: schedule:run
```

The SPA and the API can share one domain (for example `/` for the SPA and `/api` proxied to Laravel) or use two subdomains. FitCoach authenticates with **bearer tokens, not cookies**, so a cross-origin setup only needs CORS. You do not need Sanctum stateful domains.

---

## Server requirements

| Component | Version / notes |
|---|---|
| PHP | 8.2+ (FPM) with `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `bcmath`, `fileinfo`, `gd` (image thumbnails), `zip` (data export archives; JSON is used if it is missing), `intl` recommended, `redis` if you use Redis |
| Composer | 2.x |
| Node | 20+ (build machine only) |
| Database | MySQL 8 or MariaDB 10.4+, `utf8mb4` |
| Redis | Optional. Recommended for cache and queue at scale. |
| Web server | Nginx (or Apache) with HTTPS (Let's Encrypt) |
| Process manager | supervisor (or systemd) for the queue worker |

---

## Backend install

```bash
sudo mkdir -p /var/www/fitcoach && sudo chown deploy:www-data /var/www/fitcoach
git clone <repo> /var/www/fitcoach && cd /var/www/fitcoach/backend

composer install --no-dev --optimize-autoloader
cp .env.example .env            # then edit (see the table below)
php artisan key:generate

mysql -e "CREATE DATABASE fitcoach CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -e "CREATE USER 'fitcoach'@'localhost' IDENTIFIED BY '<strong-password>'; GRANT ALL ON fitcoach.* TO 'fitcoach'@'localhost';"

php artisan migrate --force
php artisan db:seed --force     # catalogue data only when APP_ENV=production (see below)
php artisan storage:link
php artisan optimize            # config + route + view + event cache

sudo chown -R deploy:www-data storage bootstrap/cache
sudo chmod -R ug+rwX storage bootstrap/cache
```

> **Demo data is skipped in production.** `DatabaseSeeder` runs `PlatformSeeder`, `PermissionSeeder` and `RoleTemplateSeeder`, then calls `DemoTenantSeeder` **only when `! app()->isProduction()`**, then runs every module seeder. Module seeders always create catalogue data, and create demo rows only outside production. The catalogue covers languages, the 17 feature flags, levels and goals, permissions, role templates, the exercise library, 108 foods, platform point rules, levels and badges, platform plans, and notification templates. Set `APP_ENV=production` **before** you seed.

---

## Environment variables

`backend/.env`:

| Variable | Production value / notes |
|---|---|
| `APP_NAME` | `FitCoach` (gyms override the display name through branding) |
| `APP_ENV` | **`production`** |
| `APP_KEY` | Generated with `php artisan key:generate`. **Back it up.** It encrypts integration credentials and push keys. |
| `APP_DEBUG` | **`false`** |
| `APP_URL` | `https://api.example.com` (used for signed media URLs and verification links) |
| `FRONTEND_URL` | `https://app.example.com`. Used in password reset links, checkout return URLs and canonical/SEO URLs. |
| `APP_LOCALE` / `APP_FALLBACK_LOCALE` | `en` |
| `LOG_CHANNEL` / `LOG_LEVEL` | `daily` (or `stack` to stderr in containers) / `warning` |
| `DB_CONNECTION` | `mysql` (or `mariadb`). The example file ships with `sqlite`, so change it. |
| `DB_HOST` `DB_PORT` `DB_DATABASE` `DB_USERNAME` `DB_PASSWORD` | Your database |
| `QUEUE_CONNECTION` | `database` (default, uses the `jobs` table) or `redis` |
| `CACHE_STORE` | `database` (default), `file` or `redis`. Cache keys are versioned, so no tag support is needed. |
| `SESSION_DRIVER` | `database` (the API is stateless, so sessions are barely used) |
| `REDIS_HOST` `REDIS_PASSWORD` `REDIS_PORT` | If you use Redis |
| `FILESYSTEM_DISK` | `local`. Public media goes to the `public` disk and private media to `local`. |
| `MAIL_MAILER` `MAIL_HOST` `MAIL_PORT` `MAIL_USERNAME` `MAIL_PASSWORD` `MAIL_SCHEME` | Real SMTP, or a provider transport |
| `MAIL_FROM_ADDRESS` `MAIL_FROM_NAME` | Sender. The per-gym display name comes from the `email.sender_name` setting or branding. |
| `STRIPE_SECRET` | `sk_live_…` (needed to use Stripe at all) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` from the Stripe dashboard webhook endpoint |
| `STRIPE_API_BASE` / `STRIPE_WEBHOOK_TOLERANCE` | Optional (default `https://api.stripe.com/v1` / `300` s) |
| `FITCOACH_PUSH_DRIVER` | `log` (default) or `fcm` |
| `FCM_PROJECT_ID` / `FCM_CREDENTIALS` / `VAPID_PUBLIC_KEY` | Push credentials (the FCM sender is a skeleton; see [FEATURES.md](FEATURES.md)) |
| `ANTHROPIC_BASE_URL` / `ANTHROPIC_DEFAULT_MODEL` | Optional overrides. The API key itself is entered per gym in Admin → Integrations (stored encrypted). |
| `BROADCAST_CONNECTION` | `log` (default). Set `reverb` only after you install broadcasting (see [modules/communication.md](modules/communication.md)). |
| `BCRYPT_ROUNDS` | `12` |

`frontend/.env.production`, read at **build** time:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://api.example.com/api/v1` |
| `VITE_GYM_SLUG` | Optional. The default gym for guest branding on a single-gym deployment, for example `iron-house`. |

Business configuration does **not** go in `.env`. Prices, tax, the payment provider per gym, units, notification channels and so on are DB settings, edited in Admin → Settings.

---

## Nginx and PHP-FPM

### API (`api.example.com`)

```nginx
server {
    listen 80;
    server_name api.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.example.com;
    root /var/www/fitcoach/backend/public;
    index index.php;

    ssl_certificate     /etc/letsencrypt/live/api.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;

    client_max_body_size 210M;          # exercise videos up to 200 MB; lower if you don't allow video
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_read_timeout 60;
    }

    location ~* \.(jpg|jpeg|png|webp|gif|svg|mp4)$ {   # /storage/* public media
        try_files $uri /index.php?$query_string;
        expires 30d;
        access_log off;
    }

    location ~ /\.(?!well-known) { deny all; }
}
```

PHP-FPM pool notes (`/etc/php/8.2/fpm/pool.d/www.conf` and `php.ini`):
- `upload_max_filesize = 200M` and `post_max_size = 210M` (to match the media caps)
- `memory_limit = 256M`
- Size `pm.max_children` to the RAM available
- Enable OPcache: `opcache.enable=1`, `opcache.validate_timestamps=0` in production, then reload FPM on every deploy

`bootstrap/app.php` trusts all proxies (`trustProxies(at: '*')`). Behind a load balancer, make sure it forwards `X-Forwarded-Proto` so HTTPS URLs (signed links) are generated correctly.

### CORS
The SPA calls the API cross-origin, so restrict allowed origins in production. Laravel's default CORS config allows `*` on `api/*`. Publish it and lock it down:

```bash
php artisan config:publish cors
```
```php
// config/cors.php
'paths' => ['api/*'],
'allowed_origins' => [env('FRONTEND_URL')],
'allowed_headers' => ['*'],          // Authorization, Accept-Language, X-Gym-Id, X-Gym-Slug, Idempotency-Key
'supports_credentials' => false,     // bearer tokens, no cookies
```

If you host more than one SPA origin, for example gym-specific domains, list them all.

---

## Build and serve the SPA

```bash
cd /var/www/fitcoach/frontend
echo "VITE_API_URL=https://api.example.com/api/v1" > .env.production
npm ci
npm run build          # → dist/
```

Serve `dist/` as static files, with a **fallback to `index.html`** so client-side routes like `/player/workouts` work on reload:

```nginx
server {
    listen 443 ssl http2;
    server_name app.example.com;
    root /var/www/fitcoach/frontend/dist;
    index index.html;

    ssl_certificate     /etc/letsencrypt/live/app.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.example.com/privkey.pem;

    location /assets/ {                 # hashed filenames → cache forever
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location / {
        add_header Cache-Control "no-cache";   # always revalidate index.html
        try_files $uri $uri/ /index.html;
    }
}
```

The SPA can be served from any static host or CDN (S3 + CloudFront, Netlify and so on), as long as it rewrites unknown paths to `/index.html`. `VITE_API_URL` is baked in at build time, so rebuild for each environment.

---

## Queue worker (supervisor)

Queued work includes mail and push notifications, announcement fan-out, async player imports, **Stripe webhook processing**, gamification refresh (badges and challenges), AI drafts, the welcome message and data exports. **Without a worker, emails, webhooks and badges never run.**

`/etc/supervisor/conf.d/fitcoach-worker.conf`:
```ini
[program:fitcoach-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/fitcoach/backend/artisan queue:work --sleep=3 --tries=3 --backoff=10 --max-time=3600
directory=/var/www/fitcoach/backend
user=deploy
numprocs=2
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
stopwaitsecs=3600
redirect_stderr=true
stdout_logfile=/var/www/fitcoach/backend/storage/logs/worker.log
```
```bash
sudo supervisorctl reread && sudo supervisorctl update && sudo supervisorctl start fitcoach-worker:*
```

Run `php artisan queue:restart` after every deploy, so workers pick up the new code.

---

## Scheduler (cron)

One cron entry runs every scheduled task in `routes/console.php`:

```cron
* * * * * cd /var/www/fitcoach/backend && php artisan schedule:run >> /dev/null 2>&1
```

| Task | Frequency |
|---|---|
| `announcements:send-scheduled` | every minute |
| `fitcoach:heartbeat` | every minute (System Health shows the scheduler as stale after 5 min) |
| `training:mark-missed` | hourly |
| `checkins:generate` | hourly |
| `challenges:finalize` | hourly |
| `memberships:check` | daily 02:00 |
| `privacy:process-deletions` | daily 03:00 |

Tasks use `withoutOverlapping()`, which needs a working cache lock store (database or Redis). Times are in the app timezone (`config/app.php`, UTC by default). Per-gym local times, such as check-in reminder hours, are handled inside the commands.

---

## Storage

```bash
php artisan storage:link        # public/storage → storage/app/public
```

| Path | Contents | Exposure |
|---|---|---|
| `storage/app/public/gyms/{id}/…` | Logos, covers, exercise images and video, avatars, CMS media, thumbnails | Public through `/storage` |
| `storage/app/private`, or the `local` disk root | Progress photos, check-in photo answers, message attachments, data exports | **Never public.** Served only through signed temporary URLs (`/api/v1/media/private/{media}`). |
| `storage/logs` | Laravel and worker logs | Rotate with `LOG_CHANNEL=daily` or logrotate |

Permissions: `storage/` and `bootstrap/cache/` must be writable by the PHP-FPM user (`www-data`) and the worker user. Use a shared group, as in the install section.

For several app servers, move the `public` disk to S3-compatible storage (`AWS_*` variables, `FILESYSTEM_DISK`). Keep private media on a private bucket and serve it through signed URLs.

---

## Caching and optimisation

```bash
php artisan config:cache
php artisan route:cache     # works: every named route is unique
php artisan view:cache
php artisan event:cache
# or all at once:
php artisan optimize
```

- `route:cache` is supported because route names across modules are unique. Keep them unique when you add routes.
- After you change `.env`, run `php artisan config:cache` again. When config is cached, `env()` is only read in config files.
- Never run `optimize` before `.env` is complete.
- Application caches (settings, feature flags, the exercise library, coach alerts) invalidate themselves through version keys. `php artisan cache:clear` is safe but rarely needed.

---

## First super admin

The demo super admin is **not** created in production. Create your platform operator once:

```bash
php artisan tinker
>>> $u = \App\Models\User::create(['first_name' => 'Platform', 'last_name' => 'Admin', 'email' => 'ops@example.com', 'password' => 'a-long-random-password']);
>>> $u->forceFill(['is_super_admin' => true, 'email_verified_at' => now()])->save();
```

Then sign in to the SPA, open **Admin → Gyms → New**, and provision the first gym with an owner. Provisioning clones the role templates and can email the owner an invitation (a password reset link).

> Legal pages: `M12CmsSeeder` creates the default legal pages (terms, privacy, cancellation policy, membership terms, coaching disclaimer) for every gym that exists when it runs. Gym provisioning does **not** call `LegalPageTemplates::ensureFor()`. After you create new gyms, re-run `php artisan db:seed --class=Database\\Seeders\\Modules\\M12CmsSeeder --force`, which is idempotent, or create the pages in Admin → Pages.

---

## Stripe

1. In Stripe, create a webhook endpoint at `https://api.example.com/api/v1/webhooks/stripe` with these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `invoice.paid`
   - `invoice.payment_failed`
   - `charge.refunded`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
2. Set `STRIPE_SECRET` and `STRIPE_WEBHOOK_SECRET`, then run `php artisan config:cache`.
3. For each gym that should charge online, set **Admin → Settings → Payments → Provider = stripe**. If the keys are missing, the gym falls back to manual payments.
4. For recurring billing, set `provider_price_id` on the membership plans. Without it, checkout is a one-off payment.
5. Make sure the queue worker is running, because webhooks are processed asynchronously.

There is a single platform Stripe account (no Stripe Connect). See [modules/billing.md](modules/billing.md#missing-integration).

---

## Backups and restore

Back up **both** the database and the files. Media and private uploads are not in the database.

```bash
#!/usr/bin/env bash
# /usr/local/bin/fitcoach-backup.sh  (cron: 30 1 * * *)
set -euo pipefail
TS=$(date +%F-%H%M)
DEST=/backups/fitcoach/$TS
mkdir -p "$DEST"

mysqldump --single-transaction --quick --routines --triggers \
  -u fitcoach -p"$DB_PASSWORD" fitcoach | gzip > "$DEST/db.sql.gz"

tar -czf "$DEST/storage.tar.gz" -C /var/www/fitcoach/backend storage/app
cp /var/www/fitcoach/backend/.env "$DEST/env.backup"      # contains APP_KEY — store encrypted!

find /backups/fitcoach -maxdepth 1 -type d -mtime +14 -exec rm -rf {} +
# then sync /backups off-site (restic, rclone, S3 with versioning, …)
```

**Restore:**
```bash
php artisan down
gunzip < db.sql.gz | mysql -u fitcoach -p fitcoach
tar -xzf storage.tar.gz -C /var/www/fitcoach/backend
cp env.backup /var/www/fitcoach/backend/.env        # the SAME APP_KEY, or encrypted credentials become unreadable
php artisan storage:link
php artisan migrate --force                          # if restoring into newer code
php artisan optimize && php artisan queue:restart
php artisan up
```

Test a restore regularly on a staging server. The `APP_KEY` must match the backup, because `gym_integrations.credentials` and `push_subscriptions.keys` are encrypted with it.

---

## Monitoring

| What | Where |
|---|---|
| **System health** (super admin) | **Admin → System health** (`GET /api/v1/admin/system/health`): database latency, queue driver with pending and failed job counts and sanitized recent failures, cache, disk writability and free space, scheduler heartbeat (stale after 5 min), mail driver, payment provider. Overall status `ok` or `degraded`. *Known issue:* the Stripe check reads `services.stripe.*`, but billing reads `billing.stripe.*` (`STRIPE_SECRET`), so a correctly configured Stripe can still show as "degraded" there. |
| Liveness | `GET /up` (Laravel health route) for load balancers and uptime monitors |
| Failed jobs | `php artisan queue:failed`, `queue:retry <id\|all>`, `queue:flush`. They also appear in System Health and as the `system.failed_jobs` alert on the admin dashboard. |
| Webhooks | The `webhook_events` table: `status` (received → processed / ignored / failed), `attempts`, `error`. A duplicate event that previously failed is reprocessed on redelivery. Query `SELECT provider, type, status, error FROM webhook_events WHERE status IN ('received','failed') ORDER BY id DESC;` (rows stuck in `received` mean the worker is not running) |
| Audit trail | **Admin → Audit logs** (logins, failed logins, role and permission changes, settings changes, CRUD on audited models) |
| Logs | `storage/logs/laravel*.log`, `worker.log`. Outside production, lazy-loading (N+1) violations are logged as warnings. |
| Scheduler | System Health heartbeat, or `php artisan schedule:list` |

Hook an error tracker (Sentry, Bugsnag, Flare) into Laravel's exception handler for alerting.

---

## Production checklist

**Application**
- [ ] `APP_ENV=production`, `APP_DEBUG=false`
- [ ] `APP_KEY` generated, backed up securely, and never rotated without re-encrypting credentials
- [ ] `APP_URL` and `FRONTEND_URL` are the real `https://` URLs
- [ ] `php artisan migrate --force` and `db:seed --force` run **with `APP_ENV=production`**, so demo tenants and `@*.test` accounts are skipped. Verify that none exist: `SELECT email FROM users WHERE email LIKE '%.test';`
- [ ] A first super admin created by hand with a strong password
- [ ] `php artisan optimize` (config, route, view and event caches) after every deploy

**Security**
- [ ] HTTPS on the API and the SPA (HSTS); HTTP redirects to HTTPS
- [ ] CORS restricted to the SPA origin(s) (`config/cors.php`)
- [ ] The built-in rate limiters kept: `api` 240/min, `auth` 10/min/IP + 5/min/email, `uploads` 30/min, `webhooks` 300/min, contact form 5/min
- [ ] The `security.*` settings reviewed (password length, login attempts, token TTL, email verification)
- [ ] The database user limited to the `fitcoach` schema; the DB not exposed publicly
- [ ] `/api/v1/docs/openapi.json` requires auth in production (automatic). Remove `public/api-docs.html` if you don't want Swagger UI exposed.

**Integrations**
- [ ] Mail: a real `MAIL_*` transport and `MAIL_FROM_*`. Test a password reset.
- [ ] Stripe (if used): `STRIPE_SECRET`, **`STRIPE_WEBHOOK_SECRET`**, the webhook endpoint registered, and per-gym provider = stripe
- [ ] Push / AI: configure them, or leave them disabled (the `ai` and `wearables` features are off by default)

**Operations**
- [ ] A queue worker under supervisor, with `queue:restart` on deploy
- [ ] Cron: `* * * * * php artisan schedule:run`. The System Health scheduler status is "ok".
- [ ] `storage:link` done; `storage/` and `bootstrap/cache/` writable
- [ ] Nightly backups of the DB, `storage/app` and `.env`, with an off-site copy and a tested restore
- [ ] Monitoring: uptime on `/up`, an error tracker, and alerts on failed jobs and webhook errors
- [ ] Legal page templates reviewed with a legal advisor (they are templates, not legal advice)

---

## Upgrades

```bash
cd /var/www/fitcoach && git pull
cd backend && composer install --no-dev --optimize-autoloader
php artisan down --retry=60
php artisan migrate --force
php artisan db:seed --force                      # idempotent: new catalogue rows, permissions, templates
php artisan fitcoach:sync-role-templates         # give existing gyms newly added template permissions
php artisan optimize && php artisan queue:restart
php artisan up
cd ../frontend && npm ci && npm run build        # then publish dist/
```

---

## Scaling notes

- **Stateless API.** Bearer tokens and no server sessions mean you can run several PHP-FPM nodes behind a load balancer. Share the database, cache and queue (use Redis), and move the `public` disk to object storage, or a shared volume for private media.
- **Queue.** Switch to `QUEUE_CONNECTION=redis` and scale `numprocs`. Consider separate queues for webhooks and notifications if fan-out grows (announcements are chunked by 200).
- **Scheduler.** Run cron on **one** node only, or use `onOneServer()` with a shared Redis cache lock.
- **Cache.** Use Redis for cache and locks. The keys are versioned, so a cache flush is never required.
- **Database.** The hot paths are already indexed: set logs by (player, exercise, date), scheduled workouts by (player, date), PRs, measurements and messages. Add read replicas for reporting if needed. Every list is paginated (max 100).
- **Media.** Put a CDN in front of `/storage` or the object store. Thumbnails are generated at upload (480 px).
- **Real-time.** Messaging uses polling by default. To push messages, enable Laravel Reverb broadcasting (`MessageSent` is already a broadcast event).
- **Tenancy.** A single database works up to a large number of gyms. Very large tenants could later be moved to dedicated databases, since `TenantContext` is the single choke point.
