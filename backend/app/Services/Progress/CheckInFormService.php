<?php

namespace App\Services\Progress;

use App\Models\CheckInForm;
use App\Models\CheckInQuestion;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Builder: saves a form and its full question list in one transaction. */
class CheckInFormService
{
    public function save(?CheckInForm $form, array $data, User $actor): CheckInForm
    {
        return DB::transaction(function () use ($form, $data, $actor) {
            $form ??= new CheckInForm(['created_by' => $actor->id]);
            $form->fill(collect($data)->only(['name', 'description', 'frequency', 'custom_days', 'due_weekday', 'is_active'])->all());
            if ($form->frequency !== 'custom') {
                $form->custom_days = null;
            }
            $form->save();

            if (array_key_exists('questions', $data)) {
                $this->syncQuestions($form, $data['questions'] ?? []);
            }

            return $form->load('questions');
        });
    }

    /** Replace the question list: items with an existing id are updated, new ones created, missing ones deleted. */
    private function syncQuestions(CheckInForm $form, array $questions): void
    {
        $existing = $form->questions()->get()->keyBy('id');
        $keep = [];
        foreach (array_values($questions) as $i => $q) {
            $attrs = [
                'type' => $q['type'],
                'label' => $q['label'],
                'help_text' => $q['help_text'] ?? null,
                'options' => in_array($q['type'], ['select', 'multiselect'], true) ? array_values($q['options'] ?? []) : null,
                'min' => $q['min'] ?? null,
                'max' => $q['max'] ?? null,
                'is_required' => (bool) ($q['is_required'] ?? false),
                'order' => $i + 1,
                'metric_key' => $q['metric_key'] ?? null,
            ];
            if (! empty($q['id']) && $existing->has($q['id'])) {
                $model = $existing[$q['id']];
                $model->fill($attrs)->save();
            } else {
                $model = $form->questions()->create($attrs);
            }
            $keep[] = $model->id;
        }
        CheckInQuestion::where('form_id', $form->id)->whereNotIn('id', $keep ?: [0])->delete();
    }

    public function reorder(CheckInForm $form, array $questionIds): CheckInForm
    {
        DB::transaction(function () use ($form, $questionIds) {
            foreach (array_values($questionIds) as $i => $id) {
                CheckInQuestion::where('form_id', $form->id)->whereKey($id)->update(['order' => $i + 1]);
            }
        });

        return $form->load('questions');
    }

    public function duplicate(CheckInForm $form, User $actor): CheckInForm
    {
        return DB::transaction(function () use ($form, $actor) {
            $form->loadMissing('questions');
            $copy = $form->replicate(['created_by']);
            $names = $form->getTranslations('name');
            foreach ($names as $locale => $name) {
                $names[$locale] = $name.' ('.($locale === 'ar' ? 'نسخة' : 'copy').')';
            }
            $copy->setTranslations('name', $names);
            $copy->created_by = $actor->id;
            $copy->save();
            foreach ($form->questions as $q) {
                $copy->questions()->create(collect($q->getAttributes())->except(['id', 'form_id', 'created_at', 'updated_at'])
                    ->merge(['label' => $q->getTranslations('label'), 'help_text' => $q->getTranslations('help_text') ?: null, 'options' => $q->options])
                    ->all());
            }

            return $copy->load('questions');
        });
    }
}
