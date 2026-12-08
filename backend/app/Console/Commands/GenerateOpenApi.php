<?php

namespace App\Console\Commands;

use App\Support\OpenApi\OpenApiGenerator;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class GenerateOpenApi extends Command
{
    protected $signature = 'fitcoach:openapi {--output= : Output path (default: ../docs/openapi.json at the monorepo root)}';

    protected $description = 'Generate the OpenAPI 3.1 spec from the api/v1 routes and FormRequest rules';

    public static function defaultPath(): string
    {
        return dirname(base_path()).DIRECTORY_SEPARATOR.'docs'.DIRECTORY_SEPARATOR.'openapi.json';
    }

    public function handle(OpenApiGenerator $generator): int
    {
        $spec = $generator->generate();
        $path = $this->option('output') ?: self::defaultPath();
        File::ensureDirectoryExists(dirname($path));
        File::put($path, json_encode($spec, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));

        $operations = collect($spec['paths'])->sum(fn ($p) => count($p));
        $this->info("OpenAPI spec written to {$path} (".count($spec['paths'])." paths, {$operations} operations).");

        return self::SUCCESS;
    }
}
