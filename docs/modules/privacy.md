# M13 — Data privacy (export, deletion, consents)

Routes: `backend/routes/api/v1/privacy.php`. Registry: `config/fitcoach_privacy.php`. Command: `privacy:process-deletions` (scheduled daily 03:00 in `routes/console.php`).

## Tables
- `consents`: user_id, gym_id, type `terms|privacy|health_data|marketing|photos`, version, accepted_at, ip, user_agent, revoked_at (append-only ledger).
- `data_exports`: uuid, user_id, status `pending|processing|ready|failed|expired`, format zip|json, private disk + path, size, completed_at, expires_at (7 days).
- `privacy_deletions`: user_id, gym_id, requested_at, processed_at, mode anonymize|delete, summary JSON (audit trail, survives anonymization).

## Endpoints
| Method | Path | Auth |
|---|---|---|
| POST | /me/data-export | bearer (5/hour) → 202; 409 if one is in progress |
| GET | /me/data-exports | bearer; each ready export has `download_url` (signed, expires in 24h) |
| GET | /privacy/exports/{uuid}/download | signed URL only |
| POST | /me/delete-account `{password, confirm: true}` | bearer |
| POST | /privacy/cancel-deletion `{email, password}` | public, `throttle:auth` (the account is deactivated, so no token) |
| GET | /me/consents | bearer → `{type: {granted, version, current_version, needs_reconsent, accepted_at, revoked_at}}` |
| POST | /me/consents `{type, accepted, version?}` | bearer |

## Export
`BuildDataExport` job → `DataExportService` iterates the registry (tables/columns guarded by `Schema::hasTable/hasColumn`), owner by `user_id` or the user's `player_id`s, child tables resolved through their parent (`through`). Output `data.json` (+README) zipped when ZipArchive exists, stored on the private `local` disk. Users row excludes password/2FA secrets. Expired files are purged by the daily command.

## Deletion
1. Request: password check, `users.deletion_requested_at`, status `deactivated` (login blocked by SetTenant), players → inactive, all tokens revoked, `privacy_deletions` row. Super admins cannot self-delete.
2. Cancel within the retention window restores `active`.
3. After `privacy.retention_days_after_deletion` (default 30) the command anonymizes: name → "Deleted User", email → `deleted-{id}-{rand}@anonymized.invalid`, phone/avatar/2FA cleared, password randomised, media attached to the user/player deleted, user soft-deleted. Per registry entry:
   - `delete: always` → rows deleted (progress photos + their media, check-ins, nutrition logs, notifications, AI drafts, reviews…)
   - `delete: history` → kept with PII columns nulled when `privacy.anonymize_workout_history_on_delete` = true (aggregates preserved), deleted otherwise
   - `delete: never` → kept, PII columns nulled (payments, invoices, memberships, consents, purchases — legal retention)

## Consent at registration
`App\Services\Privacy\ConsentService::record($user, 'terms', $version = null, $request = null)`. AuthController (core) is not edited by this module — add after the user is created in `register()`:
```php
app(\App\Services\Privacy\ConsentService::class)->record($user, 'terms', null, $request);
app(\App\Services\Privacy\ConsentService::class)->record($user, 'privacy', null, $request);
```
Versions default from `fitcoach_privacy.consent_versions`.
