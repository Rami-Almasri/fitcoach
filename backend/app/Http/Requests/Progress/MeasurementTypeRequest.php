<?php

namespace App\Http\Requests\Progress;

use App\Models\MeasurementType;
use App\Rules\Progress\Translatable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MeasurementTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';
        $id = $this->route('measurementType')?->id;
        $gymId = tenant()->id();

        return [
            'name' => [$req, Translatable::make(120)],
            'slug' => ['sometimes', 'nullable', 'string', 'alpha_dash', 'max:80',
                Rule::unique('measurement_types', 'slug')->ignore($id)->where(fn ($q) => $gymId ? $q->where('gym_id', $gymId) : $q->whereNull('gym_id'))],
            'unit_kind' => [$req, Rule::in(MeasurementType::UNIT_KINDS)],
            'default_unit' => ['nullable', 'string', 'max:16'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
