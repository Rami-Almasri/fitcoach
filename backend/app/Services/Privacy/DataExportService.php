<?php

namespace App\Services\Privacy;

use App\Models\DataExport;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** Builds a user's personal-data export (JSON, zipped when ZipArchive is available) on a private disk. */
class DataExportService
{
    public function __construct(private PrivacyRegistry $registry)
    {
    }

    public function build(DataExport $export): DataExport
    {
        $export->update(['status' => 'processing']);
        try {
            $user = User::withTrashed()->findOrFail($export->user_id);
            $payload = $this->collect($user);
            $json = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR);
            $disk = config('fitcoach_privacy.export_disk', 'local');
            $dir = "privacy-exports/{$user->id}";
            Storage::disk($disk)->makeDirectory($dir);

            if (class_exists(\ZipArchive::class)) {
                $path = "{$dir}/{$export->uuid}.zip";
                $tmp = tempnam(sys_get_temp_dir(), 'fcx');
                $zip = new \ZipArchive();
                $zip->open($tmp, \ZipArchive::CREATE | \ZipArchive::OVERWRITE);
                $zip->addFromString('data.json', $json);
                $zip->addFromString('README.txt', "Personal data export generated on ".now()->toIso8601String().".\n"
                    ."data.json contains your account and all records linked to you, grouped by table.\n"
                    ."Files such as progress photos are listed by reference; request them from your gym if needed.\n");
                $zip->close();
                Storage::disk($disk)->put($path, file_get_contents($tmp));
                @unlink($tmp);
                $format = 'zip';
            } else {
                $path = "{$dir}/{$export->uuid}.json";
                Storage::disk($disk)->put($path, $json);
                $format = 'json';
            }

            $export->update([
                'status' => 'ready',
                'format' => $format,
                'disk' => $disk,
                'path' => $path,
                'size' => Storage::disk($disk)->size($path),
                'completed_at' => now(),
                'expires_at' => now()->addDays((int) config('fitcoach_privacy.export_retention_days', 7)),
                'error' => null,
            ]);
        } catch (\Throwable $e) {
            report($e);
            $export->update(['status' => 'failed', 'error' => 'The export could not be generated.']);
        }

        return $export;
    }

    public function collect(User $user): array
    {
        $exclude = config('fitcoach_privacy.user_exclude', []);
        $account = collect((array) DB::table('users')->where('id', $user->id)->first())->except($exclude)->all();
        $playerIds = $this->registry->playerIds($user->id);
        $limit = (int) config('fitcoach_privacy.export_row_limit', 50000);
        $data = [];

        foreach ($this->registry->tables() as $table => $entry) {
            if (($entry['export'] ?? true) === false) {
                continue;
            }
            $query = $this->registry->query($table, $user->id, $playerIds);
            if (! $query) {
                continue;
            }
            $rows = $query->select("{$table}.*")->limit($limit)->get()
                ->map(fn ($r) => collect((array) $r)->except($entry['exclude'] ?? [])->all())->all();
            if ($rows) {
                $data[$table] = $rows;
            }
        }

        return [
            'generated_at' => now()->toIso8601String(),
            'format_version' => 1,
            'account' => $account,
            'data' => $data,
        ];
    }

    public function purgeExpired(): int
    {
        $count = 0;
        DataExport::query()->where('status', 'ready')->where('expires_at', '<', now())->each(function (DataExport $e) use (&$count) {
            if ($e->path) {
                Storage::disk($e->disk)->delete($e->path);
            }
            $e->update(['status' => 'expired', 'path' => null]);
            $count++;
        });

        return $count;
    }
}
