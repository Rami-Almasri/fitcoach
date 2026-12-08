<?php

namespace App\Jobs\Admin;

use App\Models\Gym;
use App\Models\User;
use App\Services\Admin\PlayerImportService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/** Runs a player CSV import in the background; the result is cached for polling. */
class ImportPlayersJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public int $timeout = 600;

    public function __construct(
        public string $importId,
        public string $path, // relative to the local disk
        public int $gymId,
        public ?int $actorId,
        public array $options = [],
    ) {
    }

    public static function cacheKey(string $importId): string
    {
        return "admin:player-import:{$importId}";
    }

    public function handle(PlayerImportService $service): void
    {
        $key = self::cacheKey($this->importId);
        Cache::put($key, ['status' => 'processing', 'gym_id' => $this->gymId], now()->addDay());

        try {
            $gym = Gym::findOrFail($this->gymId);
            if ($this->actorId && ($actor = User::find($this->actorId))) {
                Auth::setUser($actor); // attribute audit entries to the importing admin
            }
            $result = $service->import(Storage::disk('local')->path($this->path), $gym, $this->options);
            Cache::put($key, ['status' => 'completed', 'gym_id' => $this->gymId, 'result' => $result], now()->addDay());
        } catch (ValidationException $e) {
            Cache::put($key, ['status' => 'failed', 'gym_id' => $this->gymId, 'errors' => $e->errors()], now()->addDay());
        } catch (\Throwable $e) {
            Cache::put($key, ['status' => 'failed', 'gym_id' => $this->gymId, 'errors' => ['file' => [__('api.error')]]], now()->addDay());
            report($e);
        } finally {
            Storage::disk('local')->delete($this->path);
        }
    }
}
