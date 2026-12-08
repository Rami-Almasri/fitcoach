<?php

namespace App\Http\Requests\Cms;

use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Models\BlogTag;
use App\Rules\BelongsToTenant;
use App\Rules\Cms\Translatable;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class BlogPostRequest extends CmsRequest
{
    public function rules(): array
    {
        $post = $this->route('post');
        $creating = ! $post;

        return array_merge([
            'title' => [$creating ? 'required' : 'sometimes', new Translatable(200, true)],
            'slug' => [$creating ? 'required' : 'sometimes', ...$this->slugRule(),
                Rule::unique('blog_posts', 'slug')->where('gym_id', tenant()->id())->ignore($post?->id)],
            'excerpt' => ['nullable', new Translatable(500)],
            'content' => ['nullable', new Translatable(100000)],
            'category_id' => ['nullable', 'integer', BelongsToTenant::for(BlogCategory::class)],
            'tag_ids' => ['sometimes', 'array', 'max:20'],
            'tag_ids.*' => ['integer', 'distinct', BelongsToTenant::for(BlogTag::class)],
            'cover_media_id' => ['nullable', 'integer', Rule::exists('media', 'id')->where('gym_id', tenant()->id())->where('is_private', false)->whereNull('deleted_at')],
            'status' => ['sometimes', Rule::in(BlogPost::STATUSES)],
            'published_at' => ['nullable', 'date'],
        ], $this->seoRules());
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($this->input('status') === 'scheduled') {
                $at = $this->input('published_at') ?? $this->route('post')?->published_at;
                if (! $at || strtotime((string) $at) === false) {
                    $v->errors()->add('published_at', 'A publish date is required for scheduled posts.');
                }
            }
        });
    }

    public function payload(): array
    {
        $data = collect($this->validated())->only(['slug', 'category_id', 'cover_media_id', 'status', 'published_at'])->all();
        foreach (['title' => false, 'excerpt' => false, 'content' => true] as $f => $markdown) {
            if ($this->has($f)) {
                $data[$f] = $this->translatable($f, $markdown);
            }
        }
        if ($this->has('seo')) {
            $data['seo'] = $this->seo();
        }

        return $data;
    }
}
