<?php

namespace App\Http\Requests\Nutrition;

use App\Models\ServingUnit;
use App\Services\Nutrition\Translatable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ServingUnitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';
        $model = $this->route('servingUnit') ? ServingUnit::query()->find($this->route('servingUnit')) : null;
        $gymId = $model instanceof ServingUnit ? $model->gym_id : tenant()->id();

        return [
            'name' => [$req, Translatable::rule(80)],
            'code' => [$req, 'string', 'alpha_dash', 'max:32',
                Rule::unique('serving_units', 'code')
                    ->where(fn ($q) => $gymId ? $q->where('gym_id', $gymId) : $q->whereNull('gym_id'))
                    ->ignore($model instanceof ServingUnit ? $model->id : null)],
            'grams_equivalent' => ['nullable', 'numeric', 'gt:0', 'max:100000'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ];
    }
}
