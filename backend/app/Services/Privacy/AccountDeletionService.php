<?php

namespace App\Services\Privacy;

use App\Models\Media;
use App\Models\User;
use App\Services\Media\MediaService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Account deletion:
 *  request()  → deletion_requested_at, status "deactivated", tokens revoked (login blocked)
 *  cancel()   → re-activates while still inside the retention window
 *  processDue() (command privacy:process-deletions) → after privacy.retention_days_after_deletion,
 *               anonymizes PII and keeps/deletes player-owned rows per config/fitcoach_privacy.php.
 */
class AccountDeletionService
{
    public const STATUS_DEACTIVATED = 'deactivated';

    public function __construct(private PrivacyRegistry $registry)
    {
    }

    public function request(User $user, string $password): array
    {
        if ($user->is_super_admin) {
            throw ValidationException::withMessages(['account' => [__('cms.deletion_not_allowed')]]);
        }
        if (! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages(['password' => [__('auth.password')]]);
        }

        $days = (int) settings()->get('privacy.retention_days_after_deletion', 30, $user->gym_id);
        DB::transaction(function () use ($user) {
            $user->forceFill(['deletion_requested_at' => now(), 'status' => self::STATUS_DEACTIVATED])->save();
            if (Schema::hasTable('players')) {
                DB::table('players')->where('user_id', $user->id)->update(['status' => 'inactive', 'updated_at' => now()]);
            }
            DB::table('privacy_deletions')->whereNull('processed_at')->where('user_id', $user->id)->delete();
            DB::table('privacy_deletions')->insert([
                'user_id' => $user->id, 'gym_id' => $user->gym_id, 'requested_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
            $user->tokens()->delete();
        });

        return ['scheduled_for' => now()->addDays($days)->toIso8601String(), 'retention_days' => $days];
    }

    public function cancel(string $email, string $password): User
    {
        $user = User::where('email', strtolower($email))->first();
        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages(['email' => [__('auth.failed')]]);
        }
        $pending = DB::table('privacy_deletions')->where('user_id', $user->id)->whereNull('processed_at')->exists();
        if (! $user->deletion_requested_at || ! $pending) {
            throw ValidationException::withMessages(['email' => [__('cms.deletion_not_pending')]]);
        }
        DB::transaction(function () use ($user) {
            $user->forceFill(['deletion_requested_at' => null, 'status' => User::STATUS_ACTIVE])->save();
            if (Schema::hasTable('players')) {
                DB::table('players')->where('user_id', $user->id)->update(['status' => 'active', 'updated_at' => now()]);
            }
            DB::table('privacy_deletions')->where('user_id', $user->id)->whereNull('processed_at')->delete();
        });

        return $user;
    }

    /** Process every request whose retention window has elapsed. Returns processed user ids. */
    public function processDue(?callable $log = null): array
    {
        $done = [];
        foreach (DB::table('privacy_deletions')->whereNull('processed_at')->orderBy('id')->get() as $row) {
            $days = (int) settings()->get('privacy.retention_days_after_deletion', 30, $row->gym_id);
            if (\Illuminate\Support\Carbon::parse($row->requested_at)->addDays($days)->isFuture()) {
                continue;
            }
            try {
                $summary = $this->anonymize((int) $row->user_id, $row->gym_id ? (int) $row->gym_id : null);
                DB::table('privacy_deletions')->where('id', $row->id)->update([
                    'processed_at' => now(), 'mode' => $summary['mode'], 'summary' => json_encode($summary), 'updated_at' => now(),
                ]);
                $done[] = (int) $row->user_id;
                $log && $log("Processed user #{$row->user_id} ({$summary['mode']})");
            } catch (\Throwable $e) {
                Log::error('Account anonymization failed', ['user_id' => $row->user_id, 'error' => $e->getMessage()]);
                $log && $log("FAILED user #{$row->user_id}: {$e->getMessage()}");
            }
        }

        return $done;
    }

    public function anonymize(int $userId, ?int $gymId): array
    {
        $keepHistory = (bool) settings()->get('privacy.anonymize_workout_history_on_delete', true, $gymId);
        $playerIds = $this->registry->playerIds($userId);
        $summary = ['mode' => $keepHistory ? 'anonymize' : 'delete', 'deleted' => [], 'anonymized' => [], 'media_deleted' => 0];

        DB::transaction(function () use ($userId, $playerIds, $keepHistory, &$summary) {
            // Children (through-entries) first so FK constraints never block deletes.
            $tables = collect($this->registry->tables())->sortByDesc(fn ($e) => isset($e['through']) ? 1 : 0);
            foreach ($tables as $table => $entry) {
                $query = $this->registry->query($table, $userId, $playerIds);
                if (! $query) {
                    continue;
                }
                $mode = $entry['delete'] ?? 'never';
                $delete = $mode === 'always' || ($mode === 'history' && ! $keepHistory);

                if ($delete) {
                    if (! empty($entry['media']) && Schema::hasColumn($table, 'media_id')) {
                        $summary['media_deleted'] += $this->deleteMedia((clone $query)->whereNotNull('media_id')->pluck('media_id')->all());
                    }
                    $ids = (clone $query)->pluck("{$table}.id")->all();
                    if ($ids) {
                        $summary['deleted'][$table] = DB::table($table)->whereIn('id', $ids)->delete();
                    }
                } elseif (! empty($entry['pii'])) {
                    $cols = array_values(array_filter($entry['pii'], fn ($c) => Schema::hasColumn($table, $c)));
                    if ($cols) {
                        $ids = (clone $query)->pluck("{$table}.id")->all();
                        if ($ids) {
                            $summary['anonymized'][$table] = DB::table($table)->whereIn('id', $ids)->update(array_fill_keys($cols, null));
                        }
                    }
                }
            }

            // Media attached to the user or their player profile (avatars, photos, documents).
            $mediaIds = Media::withTrashed()->where(function ($q) use ($userId, $playerIds) {
                $q->where(fn ($q) => $q->where('model_type', 'user')->where('model_id', $userId));
                if ($playerIds) {
                    $q->orWhere(fn ($q) => $q->where('model_type', 'player')->whereIn('model_id', $playerIds));
                }
            })->pluck('id')->all();
            $summary['media_deleted'] += $this->deleteMedia($mediaIds);

            $user = User::withTrashed()->find($userId);
            if ($user) {
                if ($user->avatar_path) {
                    Storage::disk('public')->delete($user->avatar_path);
                }
                $user->tokens()->delete();
                $user->forceFill([
                    'first_name' => 'Deleted',
                    'last_name' => 'User',
                    'name' => 'Deleted User',
                    'email' => 'deleted-'.$user->id.'-'.Str::lower(Str::random(6)).'@'.config('fitcoach_privacy.anonymized_email_domain', 'anonymized.invalid'),
                    'phone' => null,
                    'avatar_path' => null,
                    'password' => Str::random(64),
                    'remember_token' => null,
                    'two_factor_secret' => null,
                    'two_factor_recovery_codes' => null,
                    'last_login_ip' => null,
                    'status' => self::STATUS_DEACTIVATED,
                ])->saveQuietly();
                if (! $user->trashed()) {
                    $user->deleteQuietly();
                }
            }
        });

        return $summary;
    }

    private function deleteMedia(array $ids): int
    {
        $ids = array_values(array_unique(array_filter($ids)));
        if (! $ids) {
            return 0;
        }
        $service = app(MediaService::class);
        $count = 0;
        foreach (Media::withTrashed()->whereIn('id', $ids)->get() as $media) {
            $service->delete($media);
            $count++;
        }

        return $count;
    }
}
