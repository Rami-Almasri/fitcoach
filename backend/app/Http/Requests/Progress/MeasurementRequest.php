<?php

namespace App\Http\Requests\Progress;

use App\Models\MeasurementType;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;

class MeasurementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // relationship checks happen in the controller
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $req = $creating ? 'required' : 'sometimes';

        return [
            'measurement_type_id' => [$req, 'integer', BelongsToTenant::for(MeasurementType::class, fn ($q) => $q->where('is_active', true))],
            'value' => [$req, 'numeric', 'min:0', 'max:100000'],
            'unit' => ['nullable', 'string', 'max:16'],
            'measured_at' => [$creating ? 'nullable' : 'sometimes', 'date', 'before_or_equal:'.now()->addDay()->toDateString()],
            'note' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
