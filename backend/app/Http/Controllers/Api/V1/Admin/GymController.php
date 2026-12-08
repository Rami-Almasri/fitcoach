<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Requests\Admin\Gym\GymMediaRequest;
use App\Http\Requests\Admin\Gym\StoreGymRequest;
use App\Http\Requests\Admin\Gym\SuspendGymRequest;
use App\Http\Requests\Admin\Gym\UpdateGymRequest;
use App\Http\Resources\Admin\GymDetailResource;
use App\Http\Resources\Admin\GymResource;
use App\Models\Coach;
use App\Models\Gym;
use App\Models\Player;
use App\Models\User;
use App\Services\Admin\GymService;
use App\Services\Admin\UserAccountService;
use App\Services\Gyms\GymProvisioningService;
use App\Support\Admin\Translatable;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

/** Platform gym (tenant) management — super admins only (route gate `admin.platform`). */
class GymController extends AdminController
{
    public function __construct(private GymService $gyms)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Gym::query()->withCount([
            'coaches' => fn ($q) => $q->withoutGlobalScope('gym'),
            'players' => fn ($q) => $q->withoutGlobalScope('gym'),
            'players as active_players_count' => fn ($q) => $q->withoutGlobalScope('gym')->where('status', 'active'),
        ]);

        $list = ListQuery::for($query, $request)
            ->search(['name', 'slug', 'email', 'city'])
            ->filters(['status' => 'exact', 'country' => 'exact', 'created_at' => 'date_range'])
            ->sorts(['name', 'slug', 'status', 'created_at', 'city', 'country'], default: '-created_at')
            ->withTrashed($request->boolean('trashed'));

        return $this->paginated($list->paginate(), GymResource::class);
    }

    public function store(StoreGymRequest $request, GymProvisioningService $provisioning, UserAccountService $accounts): JsonResponse
    {
        $data = $request->validated();
        $attributes = Arr::only($data, GymService::PROFILE_FIELDS);
        $owner = $data['owner'] ?? null;

        $gym = $provisioning->provision($attributes, $owner);
        if (array_key_exists('description', $data)) {
            Translatable::fill($gym, 'description', $data['description']);
            $gym->save();
        }

        if ($owner && empty($owner['password']) && ($owner['send_invite'] ?? true)) {
            $user = User::where('email', strtolower($owner['email']))->first();
            $user && $accounts->sendInvitation($user);
        }

        return $this->created(new GymDetailResource($gym->refresh()));
    }

    public function show(Gym $gym): JsonResponse
    {
        return $this->success(new GymDetailResource($gym));
    }

    public function update(UpdateGymRequest $request, Gym $gym): JsonResponse
    {
        $this->gyms->update($gym, $request->validated());

        return $this->success(new GymDetailResource($gym->refresh()), __('api.updated'));
    }

    public function destroy(Gym $gym): JsonResponse
    {
        abort_if($gym->id === auth()->user()->gym_id, 422, __('admin.cannot_modify_self'));
        $gym->delete();

        return $this->noContent();
    }

    public function restore(Gym $gym): JsonResponse
    {
        $gym->restore();

        return $this->success(new GymDetailResource($gym->refresh()), __('admin.restored'));
    }

    public function suspend(SuspendGymRequest $request, Gym $gym): JsonResponse
    {
        $this->gyms->suspend($gym, $request->validated('reason'));
        audit('gym.suspended', $gym, ['reason' => $request->validated('reason')]);

        return $this->success(new GymDetailResource($gym->refresh()), __('admin.gym_suspended'));
    }

    public function activate(Gym $gym): JsonResponse
    {
        $this->gyms->activate($gym);
        audit('gym.activated', $gym);

        return $this->success(new GymDetailResource($gym->refresh()), __('admin.gym_activated'));
    }

    public function uploadMedia(GymMediaRequest $request, Gym $gym, string $type): JsonResponse
    {
        $this->gyms->storeMedia($gym, $type, $request->file('file'));

        return $this->success(new GymDetailResource($gym->refresh()), __('api.saved'));
    }

    public function deleteMedia(Gym $gym, string $type): JsonResponse
    {
        $this->gyms->deleteMedia($gym, $type);

        return $this->success(new GymDetailResource($gym->refresh()), __('api.deleted'));
    }
}
