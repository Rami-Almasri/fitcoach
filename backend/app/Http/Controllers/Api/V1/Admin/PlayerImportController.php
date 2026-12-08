<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Player\ImportPlayersRequest;
use App\Jobs\Admin\ImportPlayersJob;
use App\Services\Admin\PlayerImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** CSV import of players (sync by default, `async=1` queues ImportPlayersJob). */
class PlayerImportController extends AdminController
{
    public function __construct(private PlayerImportService $imports)
    {
    }

    public function store(ImportPlayersRequest $request): JsonResponse
    {
        $gym = $this->requireGym();
        $options = [
            'send_invites' => $request->boolean('send_invites'),
            'dry_run' => $request->boolean('dry_run'),
        ];

        if ($request->boolean('async')) {
            $id = (string) Str::uuid();
            $path = $request->file('file')->storeAs('imports/players', $id.'.csv', 'local');
            Cache::put(ImportPlayersJob::cacheKey($id), ['status' => 'queued', 'gym_id' => $gym->id], now()->addDay());
            ImportPlayersJob::dispatch($id, $path, $gym->id, $request->user()->id, $options);

            return $this->success(['import_id' => $id, 'status' => Cache::get(ImportPlayersJob::cacheKey($id))['status'] ?? 'queued'], __('admin.import_queued'), 202);
        }

        $result = $this->imports->import($request->file('file')->getRealPath(), $gym, $options);

        return $this->success($result, __('admin.import_done'));
    }

    public function status(string $import): JsonResponse
    {
        $state = Cache::get(ImportPlayersJob::cacheKey($import));
        abort_if(! $state || ($state['gym_id'] ?? null) !== $this->requireGym()->id, 404);

        return $this->success(['import_id' => $import] + $state);
    }

    public function template(): StreamedResponse
    {
        $gymId = $this->gymId();
        $headers = $this->imports->headers($gymId);
        $sample = $this->imports->sampleRow($gymId);

        return response()->streamDownload(function () use ($headers, $sample) {
            $out = fopen('php://output', 'wb');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $headers);
            fputcsv($out, $sample);
            fclose($out);
        }, 'players-import-template.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
