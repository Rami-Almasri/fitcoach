<?php

namespace App\Services\Admin;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Operational health snapshot for platform operators. Never returns secrets:
 * only driver names, booleans, counts and sanitized failure summaries.
 */
class SystemHealthService
{
    public const HEARTBEAT_KEY = 'fitcoach:scheduler:heartbeat';

    /** Scheduler is considered stale after this many seconds without a heartbeat. */
    public const HEARTBEAT_STALE_SECONDS = 300;

    public function report(): array
    {
        $checks = [
            'database' => $this->database(),
            'queue' => $this->queue(),
            'cache' => $this->cache(),
            'storage' => $this->storage(),
            'scheduler' => $this->scheduler(),
            'mail' => ['status' => 'ok', 'driver' => (string) config('mail.default')],
            'payments' => $this->payments(),
        ];

        $statuses = collect($checks)->pluck('status');
        $overall = $statuses->contains('down') ? 'down' : ($statuses->contains('degraded') ? 'degraded' : 'ok');

        return [
            'status' => $overall,
            'checked_at' => now()->toIso8601String(),
            'environment' => app()->environment(),
            'versions' => [
                'php' => PHP_VERSION,
                'laravel' => app()->version(),
            ],
            'checks' => $checks,
        ];
    }

    /** Called every minute by `fitcoach:heartbeat`. */
    public function beat(): void
    {
        Cache::forever(self::HEARTBEAT_KEY, now()->toIso8601String());
    }

    private function database(): array
    {
        try {
            $start = microtime(true);
            DB::select('SELECT 1');
            $latency = round((microtime(true) - $start) * 1000, 2);

            return ['status' => 'ok', 'driver' => DB::connection()->getDriverName(), 'latency_ms' => $latency];
        } catch (\Throwable) {
            return ['status' => 'down', 'driver' => (string) config('database.default'), 'latency_ms' => null];
        }
    }

    private function queue(): array
    {
        $driver = (string) config('queue.default');
        $result = ['status' => 'ok', 'driver' => $driver, 'pending_jobs' => null, 'failed_jobs' => 0, 'recent_failures' => []];

        try {
            if ($driver === 'database' && Schema::hasTable('jobs')) {
                $result['pending_jobs'] = DB::table('jobs')->count();
            }
            if (Schema::hasTable('failed_jobs')) {
                $result['failed_jobs'] = DB::table('failed_jobs')->count();
                $result['recent_failures'] = DB::table('failed_jobs')
                    ->orderByDesc('failed_at')->limit(10)
                    ->get(['id', 'uuid', 'connection', 'queue', 'payload', 'exception', 'failed_at'])
                    ->map(fn ($row) => [
                        'id' => $row->id,
                        'uuid' => $row->uuid,
                        'connection' => $row->connection,
                        'queue' => $row->queue,
                        'job' => json_decode($row->payload, true)['displayName'] ?? null, // class name only, never the payload
                        'error' => $this->sanitizeException((string) $row->exception),
                        'failed_at' => $row->failed_at,
                    ])->all();
                if ($result['failed_jobs'] > 0) {
                    $result['status'] = 'degraded';
                }
            }
        } catch (\Throwable) {
            $result['status'] = 'degraded';
        }

        return $result;
    }

    private function cache(): array
    {
        $store = (string) config('cache.default');
        try {
            $key = 'health:'.Str::random(12);
            $start = microtime(true);
            Cache::put($key, 'ok', 30);
            $ok = Cache::get($key) === 'ok';
            Cache::forget($key);

            return ['status' => $ok ? 'ok' : 'down', 'driver' => $store, 'latency_ms' => round((microtime(true) - $start) * 1000, 2)];
        } catch (\Throwable) {
            return ['status' => 'down', 'driver' => $store, 'latency_ms' => null];
        }
    }

    private function storage(): array
    {
        $disks = [];
        $status = 'ok';
        foreach (['local', 'public'] as $name) {
            $disk = ['name' => $name, 'driver' => (string) config("filesystems.disks.{$name}.driver"), 'writable' => false, 'free_bytes' => null, 'total_bytes' => null];
            try {
                $file = '.health-'.Str::random(8);
                Storage::disk($name)->put($file, 'ok');
                $disk['writable'] = Storage::disk($name)->get($file) === 'ok';
                Storage::disk($name)->delete($file);
                if ($disk['driver'] === 'local' && ($root = config("filesystems.disks.{$name}.root")) && is_dir($root)) {
                    $disk['free_bytes'] = (int) @disk_free_space($root) ?: null;
                    $disk['total_bytes'] = (int) @disk_total_space($root) ?: null;
                }
            } catch (\Throwable) {
                $disk['writable'] = false;
            }
            if (! $disk['writable']) {
                $status = 'down';
            } elseif ($disk['free_bytes'] !== null && $disk['total_bytes'] && $disk['free_bytes'] / $disk['total_bytes'] < 0.05 && $status === 'ok') {
                $status = 'degraded';
            }
            $disks[] = $disk;
        }

        return ['status' => $status, 'disks' => $disks];
    }

    private function scheduler(): array
    {
        $last = Cache::get(self::HEARTBEAT_KEY);
        $age = $last ? now()->diffInSeconds(\Illuminate\Support\Carbon::parse($last), true) : null;

        return [
            'status' => $age !== null && $age <= self::HEARTBEAT_STALE_SECONDS ? 'ok' : 'degraded',
            'last_run_at' => $last,
            'seconds_since_last_run' => $age !== null ? (int) $age : null,
        ];
    }

    private function payments(): array
    {
        $provider = (string) settings()->get('payments.provider', 'manual', null);
        $configured = match ($provider) {
            'stripe' => filled(config('billing.stripe.secret')),
            default => true,
        };

        return ['status' => $configured ? 'ok' : 'degraded', 'provider' => $provider, 'configured' => $configured];
    }

    /** First line of the exception, with anything that looks like a credential masked. */
    private function sanitizeException(string $exception): string
    {
        $line = Str::limit(strtok($exception, "\n") ?: '', 300);

        return (string) preg_replace(
            ['/(password|passwd|pwd|secret|token|api[_-]?key|authorization)(\s*[=:]\s*)\S+/i', '/\b[A-Za-z0-9_\-]{32,}\b/'],
            ['$1$2[redacted]', '[redacted]'],
            $line
        );
    }
}
