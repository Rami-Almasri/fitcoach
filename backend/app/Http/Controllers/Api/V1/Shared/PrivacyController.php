<?php

namespace App\Http\Controllers\Api\V1\Shared;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\CancelDeletionRequest;
use App\Http\Requests\Cms\ConsentRequest;
use App\Http\Requests\Cms\DeleteAccountRequest;
use App\Http\Resources\Cms\DataExportResource;
use App\Jobs\BuildDataExport;
use App\Models\DataExport;
use App\Services\Privacy\AccountDeletionService;
use App\Services\Privacy\ConsentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/** /me/* privacy self-service: data export, account deletion, consents. */
class PrivacyController extends ApiController
{
    /** POST /me/data-export */
    public function requestExport(Request $request): JsonResponse
    {
        $user = $request->user();
        if (DataExport::where('user_id', $user->id)->whereIn('status', ['pending', 'processing'])->exists()) {
            return $this->error(__('cms.export_in_progress'), 409);
        }
        $export = DataExport::create([
            'uuid' => (string) Str::uuid(),
            'user_id' => $user->id,
            'gym_id' => $user->gym_id,
            'status' => 'pending',
            'disk' => config('fitcoach_privacy.export_disk', 'local'),
        ]);
        BuildDataExport::dispatch($export->id);

        return $this->success(new DataExportResource($export->fresh()), __('cms.export_requested'), 202);
    }

    /** GET /me/data-exports — download links are signed and expire after 24h. */
    public function exports(Request $request): JsonResponse
    {
        $exports = DataExport::where('user_id', $request->user()->id)->latest()->paginate(min(50, max(1, (int) $request->query('per_page', 20))));

        return $this->paginated($exports, DataExportResource::class);
    }

    /** GET /privacy/exports/{export}/download (signed, no auth header needed). */
    public function download(string $export): Response
    {
        $model = DataExport::where('uuid', $export)->firstOrFail();
        abort_unless($model->isDownloadable() && Storage::disk($model->disk)->exists($model->path), 404);

        return Storage::disk($model->disk)->download($model->path, 'my-data-'.now()->format('Y-m-d').'.'.($model->format ?? 'json'));
    }

    /** POST /me/delete-account {password, confirm: true} */
    public function deleteAccount(DeleteAccountRequest $request, AccountDeletionService $service): JsonResponse
    {
        $result = $service->request($request->user(), $request->validated('password'));

        return $this->success($result, __('cms.deletion_requested'));
    }

    /** POST /privacy/cancel-deletion {email, password} — public (the account is deactivated), throttled. */
    public function cancelDeletion(CancelDeletionRequest $request, AccountDeletionService $service): JsonResponse
    {
        $service->cancel($request->validated('email'), $request->validated('password'));

        return $this->success(null, __('cms.deletion_cancelled'));
    }

    /** GET /me/consents */
    public function consents(Request $request, ConsentService $consents): JsonResponse
    {
        return $this->success($consents->status($request->user()));
    }

    /** POST /me/consents {type, accepted: bool, version?} */
    public function updateConsent(ConsentRequest $request, ConsentService $consents): JsonResponse
    {
        $user = $request->user();
        $type = $request->validated('type');
        $request->boolean('accepted')
            ? $consents->record($user, $type, $request->validated('version'), $request)
            : $consents->revoke($user, $type);

        return $this->success($consents->status($user), __('api.saved'));
    }
}
