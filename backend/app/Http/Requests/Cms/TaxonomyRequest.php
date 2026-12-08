<?php

namespace App\Http\Requests\Cms;

use App\Rules\Cms\Translatable;
use Illuminate\Validation\Rule;

/** FAQ categories, blog categories, blog tags. Table comes from the route default `taxonomy`. */
class TaxonomyRequest extends CmsRequest
{
    public const TABLES = ['faq_category' => 'faq_categories', 'blog_category' => 'blog_categories', 'blog_tag' => 'blog_tags'];

    public function rules(): array
    {
        $table = self::TABLES[$this->route('taxonomy') ?? $this->route()?->defaults['taxonomy'] ?? 'blog_tag'] ?? 'blog_tags';
        $id = $this->route('id');
        $creating = ! $id;

        return [
            'name' => [$creating ? 'required' : 'sometimes', new Translatable(120, true)],
            'slug' => [$creating ? 'required' : 'sometimes', ...$this->slugRule(),
                Rule::unique($table, 'slug')->where('gym_id', tenant()->id())->ignore($id)],
            'description' => ['nullable', new Translatable(500)],
            'order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ];
    }

    public function payload(): array
    {
        $data = collect($this->validated())->only(['slug', 'order'])->all();
        foreach (['name', 'description'] as $f) {
            if ($this->has($f)) {
                $data[$f] = $this->translatable($f);
            }
        }

        return $data;
    }
}
