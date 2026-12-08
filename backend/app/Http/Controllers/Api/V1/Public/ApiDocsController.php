<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Console\Commands\GenerateOpenApi;
use App\Http\Controllers\Api\ApiController;
use App\Support\OpenApi\OpenApiGenerator;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\File;

/** GET /docs/openapi.json — public outside production, requires auth in production (see routes). */
class ApiDocsController extends ApiController
{
    public function __invoke(OpenApiGenerator $generator): JsonResponse
    {
        $path = GenerateOpenApi::defaultPath();
        $spec = File::exists($path) ? json_decode(File::get($path), true) : null;

        return response()->json($spec ?: $generator->generate(), 200, [], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
}
