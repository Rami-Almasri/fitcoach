<?php

namespace App\Http\Requests\Cms;

use App\Models\Faq;
use App\Models\FaqCategory;
use App\Rules\BelongsToTenant;
use App\Rules\Cms\Translatable;
use Illuminate\Validation\Rule;

class FaqRequest extends CmsRequest
{
    public function rules(): array
    {
        $creating = ! $this->route('faq');

        return [
            'category_id' => ['nullable', 'integer', BelongsToTenant::for(FaqCategory::class)],
            'question' => [$creating ? 'required' : 'sometimes', new Translatable(300, true)],
            'answer' => [$creating ? 'required' : 'sometimes', new Translatable(5000, true)],
            'order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'status' => ['sometimes', Rule::in(Faq::STATUSES)],
        ];
    }

    public function payload(): array
    {
        $data = collect($this->validated())->only(['category_id', 'order', 'status'])->all();
        if ($this->has('question')) {
            $data['question'] = $this->translatable('question');
        }
        if ($this->has('answer')) {
            $data['answer'] = $this->translatable('answer', true);
        }

        return $data;
    }
}
