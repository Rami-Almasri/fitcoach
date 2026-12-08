<?php

namespace App\Services\Cms;

use App\Models\Coach;
use App\Models\Faq;
use App\Models\FaqCategory;
use App\Models\MarketplaceListing;
use App\Models\Media;
use App\Support\Cms\Localized;

/**
 * Strict JSON schema per CMS section type. Unknown keys are rejected, every string is
 * tag-stripped, translatable values are normalized to {locale: string} maps.
 *
 * Field spec keys: type, required, max, min, values (enum), of (list item fields), model (ids/ref existence),
 * required_if [field, value]. Field types:
 *   text      translatable short text          markdown  translatable markdown (HTML stripped)
 *   string    plain string                     url       site-relative path, #anchor, https://, mailto:, tel:
 *   video_url https YouTube / Vimeo URL        media     id of a public media row of this gym
 *   integer / number / boolean / enum          ids       list of ids (existence checked in tenant when `model` set)
 *   ref       single id (existence checked)    list      list of objects with `of` fields
 */
class SectionSchemaRegistry
{
    public const TYPES = [
        'hero', 'text', 'image', 'video', 'cta', 'features', 'pricing', 'testimonials',
        'coaches', 'faq', 'gallery', 'stats', 'programs', 'contact',
    ];

    private const MODE = ['type' => 'enum', 'values' => ['all_public', 'selected'], 'default' => 'all_public'];

    public function types(): array
    {
        return self::TYPES;
    }

    public function has(string $type): bool
    {
        return in_array($type, self::TYPES, true);
    }

    /** @return array<string, array<string, array>> */
    public function schemas(): array
    {
        $heading = ['type' => 'text', 'max' => 150];
        $sub = ['type' => 'text', 'max' => 300];

        return [
            'hero' => [
                'heading' => ['type' => 'text', 'max' => 150, 'required' => true],
                'subheading' => $sub,
                'cta_label' => ['type' => 'text', 'max' => 60],
                'cta_url' => ['type' => 'url'],
                'secondary_cta_label' => ['type' => 'text', 'max' => 60],
                'secondary_cta_url' => ['type' => 'url'],
                'background_media_id' => ['type' => 'media'],
                'overlay' => ['type' => 'number', 'min' => 0, 'max' => 1],
                'alignment' => ['type' => 'enum', 'values' => ['left', 'center', 'right']],
            ],
            'text' => [
                'heading' => $heading,
                'body' => ['type' => 'markdown', 'max' => 20000, 'required' => true],
            ],
            'image' => [
                'media_id' => ['type' => 'media', 'required' => true],
                'alt' => ['type' => 'text', 'max' => 200],
                'caption' => ['type' => 'text', 'max' => 300],
                'link_url' => ['type' => 'url'],
            ],
            'video' => [
                'heading' => $heading,
                'media_id' => ['type' => 'media'],
                'video_url' => ['type' => 'video_url'],
                'poster_media_id' => ['type' => 'media'],
                'caption' => ['type' => 'text', 'max' => 300],
            ],
            'cta' => [
                'heading' => ['type' => 'text', 'max' => 150, 'required' => true],
                'text' => $sub,
                'button_label' => ['type' => 'text', 'max' => 60, 'required' => true],
                'button_url' => ['type' => 'url', 'required' => true],
                'style' => ['type' => 'enum', 'values' => ['primary', 'secondary', 'accent']],
            ],
            'features' => [
                'heading' => $heading,
                'subheading' => $sub,
                'items' => ['type' => 'list', 'required' => true, 'min' => 1, 'max' => 12, 'of' => [
                    'icon' => ['type' => 'string', 'max' => 64, 'pattern' => '/^[a-z0-9_-]+$/'],
                    'title' => ['type' => 'text', 'max' => 100, 'required' => true],
                    'text' => ['type' => 'text', 'max' => 400],
                ]],
            ],
            'pricing' => [
                'heading' => $heading,
                'subheading' => $sub,
                'mode' => self::MODE,
                'plan_ids' => ['type' => 'ids', 'max' => 12, 'model' => 'App\\Models\\MembershipPlan', 'required_if' => ['mode', 'selected']],
            ],
            'testimonials' => [
                'heading' => $heading,
                'items' => ['type' => 'list', 'required' => true, 'min' => 1, 'max' => 20, 'of' => [
                    'name' => ['type' => 'string', 'max' => 100, 'required' => true],
                    'role' => ['type' => 'text', 'max' => 100],
                    'quote' => ['type' => 'text', 'max' => 1000, 'required' => true],
                    'rating' => ['type' => 'integer', 'min' => 1, 'max' => 5],
                    'avatar_media_id' => ['type' => 'media'],
                ]],
            ],
            'coaches' => [
                'heading' => $heading,
                'subheading' => $sub,
                'mode' => self::MODE,
                'coach_ids' => ['type' => 'ids', 'max' => 24, 'model' => Coach::class, 'required_if' => ['mode', 'selected']],
                'limit' => ['type' => 'integer', 'min' => 1, 'max' => 24],
            ],
            'faq' => [
                'heading' => $heading,
                'category_id' => ['type' => 'ref', 'model' => FaqCategory::class],
                'faq_ids' => ['type' => 'ids', 'max' => 50, 'model' => Faq::class],
                'limit' => ['type' => 'integer', 'min' => 1, 'max' => 50],
            ],
            'gallery' => [
                'heading' => $heading,
                'items' => ['type' => 'list', 'required' => true, 'min' => 1, 'max' => 30, 'of' => [
                    'media_id' => ['type' => 'media', 'required' => true],
                    'alt' => ['type' => 'text', 'max' => 200],
                    'caption' => ['type' => 'text', 'max' => 300],
                ]],
            ],
            'stats' => [
                'heading' => $heading,
                'items' => ['type' => 'list', 'required' => true, 'min' => 1, 'max' => 8, 'of' => [
                    'value' => ['type' => 'string', 'max' => 20, 'required' => true],
                    'suffix' => ['type' => 'string', 'max' => 10],
                    'label' => ['type' => 'text', 'max' => 80, 'required' => true],
                ]],
            ],
            'programs' => [
                'heading' => $heading,
                'subheading' => $sub,
                'mode' => self::MODE,
                'listing_ids' => ['type' => 'ids', 'max' => 24, 'model' => MarketplaceListing::class, 'required_if' => ['mode', 'selected']],
                'limit' => ['type' => 'integer', 'min' => 1, 'max' => 24],
            ],
            'contact' => [
                'heading' => $heading,
                'text' => ['type' => 'text', 'max' => 1000],
                'show_form' => ['type' => 'boolean'],
                'show_map' => ['type' => 'boolean'],
                'show_hours' => ['type' => 'boolean'],
                'show_social' => ['type' => 'boolean'],
            ],
        ];
    }

    /** Type-level rules that span several fields. */
    private function oneOf(string $type): array
    {
        return ['video' => [['media_id', 'video_url']]][$type] ?? [];
    }

    public function schema(string $type): array
    {
        return $this->schemas()[$type] ?? [];
    }

    /**
     * Validate + sanitize section data.
     *
     * @return array{0: array, 1: array<string, array<int,string>>} [clean data, errors keyed by "$prefix.field"]
     */
    public function validate(string $type, mixed $data, string $prefix = 'data'): array
    {
        if (! $this->has($type)) {
            return [[], ["{$prefix}" => ['Unknown section type.']]];
        }
        if ($data === null) {
            $data = [];
        }
        if (! is_array($data) || (array_is_list($data) && $data !== [])) {
            return [[], [$prefix => ['The section data must be an object.']]];
        }

        $errors = [];
        $clean = $this->validateObject($this->schema($type), $data, $prefix, $errors);

        foreach ($this->oneOf($type) as $group) {
            $present = array_filter($group, fn ($f) => isset($clean[$f]) && $clean[$f] !== '' && $clean[$f] !== null);
            if (! $present) {
                $errors[$prefix.'.'.$group[0]][] = 'One of '.implode(', ', $group).' is required.';
            }
        }

        return [$clean, $errors];
    }

    private function validateObject(array $fields, array $data, string $prefix, array &$errors): array
    {
        $clean = [];
        foreach (array_diff(array_keys($data), array_keys($fields)) as $unknown) {
            $errors["{$prefix}.{$unknown}"][] = 'This field is not allowed for this section type.';
        }

        foreach ($fields as $name => $spec) {
            $path = "{$prefix}.{$name}";
            $value = $data[$name] ?? null;
            $empty = $value === null || $value === '' || $value === [];

            $required = ! empty($spec['required']);
            if (isset($spec['required_if'])) {
                [$other, $expected] = $spec['required_if'];
                $required = $required || (($data[$other] ?? ($fields[$other]['default'] ?? null)) === $expected);
            }

            if ($empty) {
                if ($required) {
                    $errors[$path][] = 'This field is required.';
                } elseif (array_key_exists('default', $spec)) {
                    $clean[$name] = $spec['default'];
                }
                continue;
            }

            $result = $this->validateField($spec, $value, $path, $errors);
            if ($result !== null) {
                $clean[$name] = $result;
            }
        }

        return $clean;
    }

    private function validateField(array $spec, mixed $value, string $path, array &$errors): mixed
    {
        $max = $spec['max'] ?? null;
        $min = $spec['min'] ?? null;

        switch ($spec['type']) {
            case 'text':
            case 'markdown':
                $markdown = $spec['type'] === 'markdown';
                if (is_string($value)) {
                    $value = Localized::normalize($value);
                }
                if (! is_array($value) || ! Localized::isLocaleMap($value)) {
                    $errors[$path][] = 'Must be a string or an object of translations ({"en": "...", "ar": "..."}).';

                    return null;
                }
                foreach ($value as $locale => $text) {
                    if ($text !== null && ! is_string($text)) {
                        $errors["{$path}.{$locale}"][] = 'Must be a string.';

                        return null;
                    }
                    $text = ContentSanitizer::translatable((string) $text, $markdown);
                    if ($max && mb_strlen($text) > $max) {
                        $errors["{$path}.{$locale}"][] = "May not be greater than {$max} characters.";
                    }
                    $value[$locale] = $text;
                }

                return $value;

            case 'string':
                if (! is_string($value) && ! is_numeric($value)) {
                    $errors[$path][] = 'Must be a string.';

                    return null;
                }
                $value = ContentSanitizer::text((string) $value);
                if ($max && mb_strlen($value) > $max) {
                    $errors[$path][] = "May not be greater than {$max} characters.";
                }
                if (isset($spec['pattern']) && ! preg_match($spec['pattern'], $value)) {
                    $errors[$path][] = 'Format is invalid.';
                }

                return $value;

            case 'url':
                if (! is_string($value) || mb_strlen($value) > 500 || ! ContentSanitizer::isSafeUrl(trim($value))) {
                    $errors[$path][] = 'Must be a site-relative path (/...), an anchor (#...), or an https:// URL.';

                    return null;
                }

                return trim($value);

            case 'video_url':
                if (! is_string($value) || ! preg_match('#^https://(www\.)?(youtube\.com/(watch\?v=|embed/)|youtu\.be/|(player\.)?vimeo\.com/)[A-Za-z0-9_?=&/-]+$#', trim($value))) {
                    $errors[$path][] = 'Must be an https YouTube or Vimeo URL.';

                    return null;
                }

                return trim($value);

            case 'media':
                if (! is_numeric($value) || (int) $value != $value) {
                    $errors[$path][] = 'Must be a media id.';

                    return null;
                }
                $exists = Media::query()->whereKey((int) $value)->where('gym_id', tenant()->id())->where('is_private', false)->exists();
                if (! $exists) {
                    $errors[$path][] = 'The selected media is invalid.';

                    return null;
                }

                return (int) $value;

            case 'integer':
                if (filter_var($value, FILTER_VALIDATE_INT) === false) {
                    $errors[$path][] = 'Must be an integer.';

                    return null;
                }
                $value = (int) $value;
                if (($min !== null && $value < $min) || ($max !== null && $value > $max)) {
                    $errors[$path][] = "Must be between {$min} and {$max}.";
                }

                return $value;

            case 'number':
                if (! is_numeric($value)) {
                    $errors[$path][] = 'Must be a number.';

                    return null;
                }
                $value = $value + 0;
                if (($min !== null && $value < $min) || ($max !== null && $value > $max)) {
                    $errors[$path][] = "Must be between {$min} and {$max}.";
                }

                return $value;

            case 'boolean':
                $bool = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                if ($bool === null) {
                    $errors[$path][] = 'Must be true or false.';
                }

                return $bool;

            case 'enum':
                if (! is_string($value) || ! in_array($value, $spec['values'], true)) {
                    $errors[$path][] = 'Must be one of: '.implode(', ', $spec['values']).'.';

                    return null;
                }

                return $value;

            case 'ref':
            case 'ids':
                $ids = $spec['type'] === 'ref' ? [$value] : $value;
                if (! is_array($ids) || ! array_is_list($ids)) {
                    $errors[$path][] = 'Must be a list of ids.';

                    return null;
                }
                foreach ($ids as $id) {
                    if (filter_var($id, FILTER_VALIDATE_INT) === false) {
                        $errors[$path][] = 'Must contain integer ids only.';

                        return null;
                    }
                }
                $ids = array_values(array_unique(array_map('intval', $ids)));
                if ($max && $spec['type'] === 'ids' && count($ids) > $max) {
                    $errors[$path][] = "May not contain more than {$max} items.";
                }
                $model = $spec['model'] ?? null;
                if ($model && class_exists($model) && $ids && $model::query()->whereKey($ids)->count() !== count($ids)) {
                    $errors[$path][] = 'One or more selected ids are invalid.';
                }

                return $spec['type'] === 'ref' ? $ids[0] : $ids;

            case 'list':
                if (! is_array($value) || ! array_is_list($value)) {
                    $errors[$path][] = 'Must be a list.';

                    return null;
                }
                if ($min && count($value) < $min) {
                    $errors[$path][] = "Must contain at least {$min} items.";
                }
                if ($max && count($value) > $max) {
                    $errors[$path][] = "May not contain more than {$max} items.";

                    return null;
                }
                $items = [];
                foreach ($value as $i => $item) {
                    if (! is_array($item) || (array_is_list($item) && $item !== [])) {
                        $errors["{$path}.{$i}"][] = 'Must be an object.';
                        continue;
                    }
                    $items[] = $this->validateObject($spec['of'], $item, "{$path}.{$i}", $errors);
                }

                return $items;
        }

        return null;
    }

    /** Machine-readable description for the admin builder UI and API docs. */
    public function describe(): array
    {
        $out = [];
        foreach ($this->schemas() as $type => $fields) {
            $out[] = ['type' => $type, 'fields' => $this->describeFields($fields), 'one_of' => $this->oneOf($type)];
        }

        return $out;
    }

    private function describeFields(array $fields): array
    {
        $out = [];
        foreach ($fields as $name => $spec) {
            $row = ['name' => $name, 'type' => $spec['type'], 'required' => ! empty($spec['required'])];
            foreach (['max', 'min', 'values', 'default', 'required_if'] as $k) {
                if (array_key_exists($k, $spec)) {
                    $row[$k] = $spec[$k];
                }
            }
            if (isset($spec['model'])) {
                $row['references'] = class_basename($spec['model']);
            }
            if ($spec['type'] === 'list') {
                $row['item_fields'] = $this->describeFields($spec['of']);
            }
            $out[] = $row;
        }

        return $out;
    }
}
