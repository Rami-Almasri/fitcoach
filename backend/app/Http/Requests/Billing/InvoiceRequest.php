<?php

namespace App\Http\Requests\Billing;

use App\Models\Player;
use App\Rules\BelongsToTenant;
use Illuminate\Foundation\Http\FormRequest;

class InvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'player_id' => ['nullable', 'integer', BelongsToTenant::for(Player::class)],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'currency' => ['nullable', 'string', 'size:3', 'alpha'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'status' => ['sometimes', 'in:draft,open'],
            'items' => [$req, 'array', 'min:1', 'max:50'],
            'items.*.description' => ['required', 'string', 'max:255'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.01', 'max:100000'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0', 'max:99999999'],
        ];
    }
}
