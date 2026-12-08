<?php

namespace App\Jobs;

use App\Models\DataExport;
use App\Services\Privacy\DataExportService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class BuildDataExport implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;

    public int $timeout = 600;

    public function __construct(public int $exportId)
    {
    }

    public function handle(DataExportService $service): void
    {
        $export = DataExport::find($this->exportId);
        if ($export && in_array($export->status, ['pending', 'processing'], true)) {
            $service->build($export);
        }
    }
}
