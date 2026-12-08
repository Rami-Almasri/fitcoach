<?php

namespace App\Http\Requests\Communication;

use App\Models\Message;
use Illuminate\Foundation\Http\FormRequest;

class SendMessageRequest extends FormRequest
{
    /** Attachments: images + PDF only (stored as PRIVATE media). */
    public const ATTACHMENT_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

    public const ATTACHMENT_MAX_KB = 10240;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'body' => ['nullable', 'string', 'max:'.Message::MAX_BODY, 'required_without:attachments'],
            'attachments' => ['nullable', 'array', 'max:'.Message::MAX_ATTACHMENTS],
            'attachments.*' => ['file', 'mimetypes:'.implode(',', self::ATTACHMENT_MIMES), 'max:'.self::ATTACHMENT_MAX_KB],
        ];
    }
}
