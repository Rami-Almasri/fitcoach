<?php

namespace App\Http\Requests\Communication;

use App\Models\Announcement;
use App\Models\Role;
use App\Models\User;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AnnouncementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';
        $gymId = tenant()->id();

        return [
            'title' => [$req, 'string', 'max:200'],
            'body' => [$req, 'string', 'max:10000'],
            'audience' => [$req, 'string', Rule::in(Announcement::AUDIENCES)],
            'role_id' => ['nullable', 'required_if:audience,role', 'integer', Rule::exists((new Role)->getTable(), 'id')->where('gym_id', $gymId)],
            'user_ids' => ['nullable', 'required_if:audience,custom', 'array', 'max:5000'],
            'user_ids.*' => ['integer', 'distinct', BelongsToTenant::for(User::class, fn ($q) => $q->where('gym_id', $gymId))],
            'scheduled_at' => ['nullable', 'date', 'after:now'],
        ];
    }
}
