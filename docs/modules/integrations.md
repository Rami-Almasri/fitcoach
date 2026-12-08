# M13 — Integrations registry & AI-ready architecture

Routes: `backend/routes/api/v1/integrations.php`. Catalogue: `config/fitcoach_integrations.php`. Prompts: `config/fitcoach_ai.php`.

## Tables
- `gym_integrations`: gym_id, key, is_enabled, credentials (`encrypted:array`, hidden, excluded from audit), settings JSON, status `connected|error|disabled`, last_tested_at, last_synced_at, last_error. Unique (gym_id, key).
- `ai_drafts`: gym_id, user_id, player_id, type `workout_draft|progress_summary|exercise_alternatives|player_insight`, input, output, status `pending|ready|failed|accepted|discarded`, provider, model, tokens, error, reviewed_by/at.

## Endpoints
| Method | Path | Permission |
|---|---|---|
| GET | /admin/integrations | integrations.manage |
| GET | /admin/integrations/{key} | integrations.manage |
| PUT | /admin/integrations/{key} `{is_enabled, credentials{}, settings{}}` | integrations.manage |
| POST | /admin/integrations/{key}/test | integrations.manage (throttled) |
| DELETE | /admin/integrations/{key}/credentials | integrations.manage |
| GET/POST | /coach/ai/drafts | portal.coach, feature `ai` |
| GET | /coach/ai/drafts/{draft} | owner only |
| POST | /coach/ai/drafts/{draft}/accept, /discard | owner only |

Credentials are **write-only**: responses contain `has_credentials` and per field `{label, required, secret, set, last4}`. Merge rule on PUT: non-empty value replaces, `null`/"" removes, omitted keeps. Unknown fields / bad format → 422. Enabling requires all required fields.
Test: presence + format always; a live check only when the catalogue `driver` implements `App\Contracts\Integrations\TestsConnection` (`live: true|false` in the response).

## Catalogue status
| Key | Status | Missing to work end-to-end |
|---|---|---|
| anthropic | **available** | — (Messages API over HTTP; live test = `GET /v1/models`) |
| stripe | registry only | Checkout lives in the billing module (`PaymentGateway`); per-gym keys stored here are not yet read by billing |
| firebase_fcm | planned | FCM HTTP v1 sender for the NotificationService `push` channel |
| smtp / mailgun / ses | planned | Per-gym mailer resolution (platform mailer is used); mailgun/ses packages |
| whatsapp_cloud | planned | `MessagingProvider` implementation + notification channel + webhook |
| google_calendar | planned | Per-coach OAuth flow + `CalendarProvider` implementation |
| apple_health | planned | No server API — a native iOS app must read HealthKit and push to the API |
| garmin | planned | Garmin Health API partner approval + `WearableProvider` |
| fitbit / whoop / oura | planned | Per-player OAuth + `WearableProvider` writing `daily_metrics` |
| openai | planned | `AiProvider` implementation registered in `AiProviderFactory::DRIVERS` |

Contracts: `App\Contracts\Integrations\{WearableProvider (fetchDailyMetrics(Player, from, to)), CalendarProvider, MessagingProvider, TestsConnection}`, `App\Contracts\AI\AiProvider (complete(prompt, options): AiResponse)`.

## AI drafts
- `POST /coach/ai/drafts {type, player_id?, input{}}` → 202, queued `GenerateAiDraft` job. `player_id` required for progress_summary / player_insight and must be accessible to the coach; `input.exercise_id` required for exercise_alternatives.
- Provider: `AiProviderFactory` picks the first enabled integration with an API key in `fitcoach_ai.providers` order (anthropic). Otherwise `NullAiProvider` → draft `failed` with "AI provider not configured…" — no fake output.
- `AnthropicAiProvider`: `POST {base}/v1/messages` with `x-api-key`, `anthropic-version: 2023-06-01`; model from integration setting `model` (default `claude-sonnet-5`, env `ANTHROPIC_DEFAULT_MODEL`); `max_tokens` setting (default 16000); refusals and errors → failed draft. Output must be a JSON object (schema per type in config) else failed.
- Context sent is anonymised: age, gender, height, weight, level, goal — never name, email or phone.
- **Accept never applies anything**: returns `{draft, payload, applied: false, next_step: "open_in_builder"}` for the coach to edit in the builder.
