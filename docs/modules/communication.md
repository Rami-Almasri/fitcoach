# Communication module (messaging, notifications, push, announcements)

Routes: `backend/routes/api/v1/communication.php` · Migrations `2026_01_08_*` · Seeder `M08CommunicationSeeder` · Tests `tests/Feature/Comms/` (`php artisan test --filter=Comms`).

## Tables
| Table | Notes |
|---|---|
| `conversations` | gym_id, type `direct\|group`, title, created_by, `direct_key` ("minId:maxId", unique per gym → idempotent direct chats), last_message_at |
| `conversation_participants` | conversation_id+user_id unique, role `member\|admin`, last_read_message_id / last_read_at (read receipts), muted, joined_at, left_at |
| `messages` | gym_id, conversation_id, sender_id, body (plain text, max 5000), type `text\|image\|file\|system`, edited_at, soft deletes, index (conversation_id, id) |
| `message_attachments` | message_id, media_id (**private** media, served via signed URLs) |
| `notifications` | Laravel database channel (core migration). `type` = event key |
| `notification_templates` | core table; gym_id NULL = platform default, gym row = override |
| `notification_preferences` | user_id+event+channel unique, enabled (missing row = enabled) |
| `push_subscriptions` | user_id, type `webpush\|fcm\|apns`, endpoint/token, endpoint_hash (unique), keys (encrypted JSON), device_name, last_used_at |
| `announcements` | gym_id, author_id, title, body, audience `all\|players\|coaches\|role\|custom`, role_id, user_ids JSON, scheduled_at, sent_at, status `draft\|scheduled\|sending\|sent`, recipients_count |

## Endpoints (all `auth:sanctum` + `tenant`)
### Messaging — `feature:messaging`, `permission:messages.use`
| Method | Path | Notes |
|---|---|---|
| GET | `/messaging/contacts?search=` | people I may message (paginated) |
| GET | `/conversations?search=&type=` | my conversations, latest activity first; search by participant name/title |
| POST | `/conversations` `{user_id}` | direct chat; 201 created / 200 existing (idempotent); 403 not allowed; 422 unknown/other-gym user |
| POST | `/conversations/group` `{title, user_ids[]}` | staff only |
| GET/PATCH | `/conversations/{id}` | PATCH `{title}` group admins |
| POST / DELETE | `/conversations/{id}/participants` `{user_ids[]}` · `/participants/{userId}` | group admin adds/removes; anyone may leave |
| POST | `/conversations/{id}/mute` `{muted}` | muted = no notifications |
| POST | `/conversations/{id}/read` `{message_id}` | read pointer only moves forward; returns `unread_total` |
| GET | `/conversations/{id}/messages?before_id=&after_id=&limit=30` | newest first, cursor based; `meta {has_more, oldest_id, newest_id, limit}` |
| POST | `/conversations/{id}/messages` | multipart `body`, `attachments[]` (≤5, jpeg/png/webp/gif/pdf, ≤10 MB) |
| PUT / DELETE | `/messages/{id}` | own messages only; delete = soft delete (shown as deleted) |
| GET | `/messages/unread-count` | `{count}` |

Non-participants (and other gyms) get **404**; participants editing others' messages get 403.

### Notification center (any authenticated user)
`GET /notifications?unread=1&type=` (meta.unread_count) · `GET /notifications/unread-count` · `POST /notifications/{id}/read` · `POST /notifications/read-all` · `DELETE /notifications/{id}` · `GET|PUT /notifications/preferences` (`{preferences:[{event,channel,enabled}]}`).

### Push devices
`GET /push/config` · `GET|POST /push/subscriptions` (`{type, endpoint, keys{p256dh,auth}, device_name}` upsert) · `DELETE /push/subscriptions/{id}` · `POST /push/unsubscribe {type, endpoint}`.

### Announcements — `permission:announcements.send`
`GET|POST /announcements` · `GET|PUT|DELETE /announcements/{id}` · `POST /announcements/{id}/send` (202, queued) · `GET /announcements/{id}/recipients-count`.

### Notification templates — `permission:portal.admin` + `notifications.manage`
`GET /admin/notification-templates?filter[event]=&filter[channel]=&filter[scope]=platform|gym` · `GET .../events` (catalogue) · `POST` (create gym template) · `GET|PUT|DELETE .../{id}` · `POST .../{id}/customize` (copy platform → gym override; idempotent) · `POST .../{id}/reset` (delete override, returns default) · `GET .../{id}/preview?locale=` · `POST .../preview {event,title,body,action_url?,locale?}`.
Placeholders `{{var}}` are validated against `config/fitcoach_notification_events.php` (event variables + global variables) → 422 listing unknown ones. Gym admins cannot edit platform defaults (403); super admins can.

## JSON shapes
Conversation list item:
```json
{"id":3,"type":"direct","title":null,"display_title":"Jordan Reyes","created_by":5,"last_message_at":"…","unread_count":2,
 "muted":false,"is_admin":false,
 "participants":[{"user_id":5,"name":"Alex Morgan","avatar_url":null,"role":"member","is_me":true,"last_read_message_id":40,"last_read_at":"…"}],
 "last_message":{"id":41,"sender_id":7,"sender_name":"Jordan Reyes","type":"text","preview":"Bench felt strong…","created_at":"…"},
 "created_at":"…"}
```
Message item:
```json
{"id":41,"conversation_id":3,"sender":{"id":7,"name":"Jordan Reyes","avatar_url":null},"type":"file","body":"my log",
 "is_mine":false,"is_deleted":false,"edited_at":null,
 "attachments":[{"id":1,"media_id":9,"kind":"document","mime_type":"application/pdf","original_name":"log.pdf","size":20480,
   "width":null,"height":null,"url":"https://…/media/private/…?signature=…","thumbnail_url":null}],
 "created_at":"…"}
```
Notification item: `{"id":"uuid","event":"pr.created","title":"…","body":"…","action_url":"/player/progress","meta":{…},"read_at":null,"created_at":"…"}`

## Rules & decisions
- **Who can message whom** (same gym, both need `messages.use`, recipient active): staff (`portal.coach`/`portal.admin`) ↔ staff; staff → players they can access (`Player::isAccessibleBy`: assigned coach or `players.view_all`); player → assigned coach or staff with `players.view_all`; never player ↔ player. Re-checked on every send in direct chats (coach reassignment). Contacts list is role-based (direct user permissions are ignored).
- Bodies are stored verbatim as **plain text** (control chars stripped). The API never renders HTML; clients must render text.
- `message.received` is throttled: at most one notification per conversation per recipient per 5 minutes (`NotificationService::notifyThrottled`, cache-based). Muted participants are not notified. Seeded channels: `in_app` + `push` (push is off unless the gym enables it) — no mail by default.
- **Polling**: `GET …/messages?after_id=<newest_id>` + `GET /messages/unread-count`. **Websockets later**: `App\Events\MessageSent` implements `ShouldBroadcastNow` but `broadcastWhen()` only returns true when `BROADCAST_CONNECTION` is not `null`/`log`; otherwise it is a plain event. To enable: `php artisan install:broadcasting` (Reverb), `BROADCAST_CONNECTION=reverb`, authorize `conversation.{id}` in `routes/channels.php` for active participants, listen to `.message.sent` and fetch with `after_id`.
- Route model binding runs before the `tenant` middleware in this app, so controllers resolve models explicitly (`Model::query()->findOrFail($id)`) to keep tenant scopes applied.

## Notification core (owned here)
`NotificationService::notify($users, $event, $vars = [], $meta = [])` — signature unchanged. Per recipient/channel: active template (gym override → platform) AND channel enabled for the gym (`notifications.email_enabled`, `notifications.push_enabled`) AND user not opted out (unless the event is `configurable: false`). Injects `recipient_name`, `gym_name`, `app_name`. In-app is written synchronously (`viaConnections`); mail/push are queued (`ShouldQueue`).
- Events catalogue: `config/fitcoach_notification_events.php` (all CONVENTIONS keys + `user.welcome`, `password.reset`). Other modules may add their keys with a minimal edit.
- **Email**: branded view `resources/views/mail/templated.blade.php` (+ `-text`) via `App\Services\Notifications\MailBranding`: gym logo/name/primary colour, support e-mail, `dir="rtl"` for ar/fa/he/ur. Sender name: setting `email.sender_name` → branding `email_sender_name` → app name.
- **Welcome**: `App\Listeners\Communication\SendWelcomeNotification` (queued) on `Illuminate\Auth\Events\Registered` → `user.welcome`. Modules that create users without `Registered` can call `notify($user, 'user.welcome', ['name'=>…, 'login_url'=>…])`.
- **Password reset**: `CommunicationServiceProvider` sets `ResetPassword::toMailUsing`: uses the `password.reset` mail template when present, otherwise Laravel's default text.
- **Push**: `App\Notifications\Channels\PushChannel` → `App\Contracts\PushProvider` (bound from `config/fitcoach_push.php`, `FITCOACH_PUSH_DRIVER=log|fcm`). `LogPushProvider` (default) only logs. `FcmPushProvider` is a documented skeleton: logs and returns "skipped" when credentials are missing and never fakes delivery. `RESULT_GONE` deletes the subscription.
- **Announcements**: `SendAnnouncementJob` (queued, chunks of 200) uses the `announcement` template (`{{title}}`, `{{body}}`, `{{author_name}}`). Claiming is atomic (`draft|scheduled → sending`), so the same announcement is never sent twice. Scheduler: `announcements:send-scheduled` every minute (`routes/console.php`).

## Settings used
`notifications.email_enabled`, `notifications.push_enabled`, `email.sender_name`, `general.support_email`, `general.app_name`.

## Shared files touched (minimal edits)
`bootstrap/providers.php` (+`CommunicationServiceProvider`), `routes/console.php` (schedule line). Notification core files rewritten by this module: `NotificationService`, `TemplatedNotification`.
