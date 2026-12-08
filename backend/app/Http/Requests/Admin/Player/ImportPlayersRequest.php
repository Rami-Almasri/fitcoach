<?php

namespace App\Http\Requests\Admin\Player;

use Illuminate\Foundation\Http\FormRequest;

class ImportPlayersRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('players.import') && $this->user()->can('players.create');
    }

    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'max:5120', 'mimetypes:text/csv,text/plain,application/csv,application/vnd.ms-excel,text/x-csv'],
            'send_invites' => ['sometimes', 'boolean'],
            'dry_run' => ['sometimes', 'boolean'],
            'async' => ['sometimes', 'boolean'],
        ];
    }
}
