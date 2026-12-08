<?php

namespace App\Http\Requests\Cms;

use App\Models\CmsPage;
use App\Rules\Cms\Translatable;
use App\Services\Cms\SectionSchemaRegistry;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Create/update a page with (optionally) its full section list in one transactional request.
 * Section `data` is validated strictly per type by SectionSchemaRegistry.
 */
class CmsPageRequest extends CmsRequest
{
    private array $cleanSections = [];

    public function rules(): array
    {
        $page = $this->route('page');
        $creating = ! $page;
        $max = (int) config('fitcoach_cms.max_sections', 40);

        return array_merge([
            'title' => [$creating ? 'required' : 'sometimes', new Translatable(150, true)],
            'slug' => [$creating ? 'required' : 'sometimes', ...$this->slugRule(),
                Rule::unique('cms_pages', 'slug')->where('gym_id', tenant()->id())->ignore($page?->id)],
            'type' => ['sometimes', Rule::in(CmsPage::TYPES)],
            'template' => ['nullable', 'string', 'max:64', 'regex:/^[a-z0-9_-]+$/'],
            'status' => ['sometimes', Rule::in(CmsPage::STATUSES)],
            'published_at' => ['nullable', 'date'],
            'show_in_nav' => ['sometimes', 'boolean'],
            'nav_location' => ['sometimes', Rule::in(CmsPage::NAV_LOCATIONS)],
            'nav_order' => ['sometimes', 'integer', 'min:0', 'max:10000'],
            'sections' => ['sometimes', 'array', "max:{$max}"],
            'sections.*.id' => ['nullable', 'integer'],
            'sections.*.type' => ['required', Rule::in(SectionSchemaRegistry::TYPES)],
            'sections.*.is_visible' => ['sometimes', 'boolean'],
            'sections.*.data' => ['present'],
        ], $this->seoRules());
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($v->errors()->isNotEmpty() || ! $this->has('sections')) {
                return;
            }
            $registry = app(SectionSchemaRegistry::class);
            foreach ((array) $this->input('sections', []) as $i => $section) {
                [$clean, $errors] = $registry->validate((string) ($section['type'] ?? ''), $section['data'] ?? [], "sections.{$i}.data");
                foreach ($errors as $key => $messages) {
                    foreach ($messages as $m) {
                        $v->errors()->add($key, $m);
                    }
                }
                $this->cleanSections[] = [
                    'id' => isset($section['id']) ? (int) $section['id'] : null,
                    'type' => $section['type'],
                    'is_visible' => filter_var($section['is_visible'] ?? true, FILTER_VALIDATE_BOOLEAN),
                    'data' => $clean,
                ];
            }
        });
    }

    /** Sanitized sections (null when the request did not include `sections`). */
    public function sections(): ?array
    {
        return $this->has('sections') ? $this->cleanSections : null;
    }

    public function attributesForPage(): array
    {
        $data = collect($this->validated())->only(['slug', 'type', 'template', 'status', 'published_at', 'show_in_nav', 'nav_location', 'nav_order'])->all();
        if ($this->has('title')) {
            $data['title'] = $this->translatable('title');
        }
        if ($this->has('seo')) {
            $data['seo'] = $this->seo();
        }

        return $data;
    }
}
