<?php

namespace App\Services\Admin;

use App\Models\Coach;
use App\Models\ExperienceLevel;
use App\Models\Gym;
use App\Models\Player;
use App\Models\TrainingGoal;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * CSV player import. Every row is validated independently; valid rows are created (each in
 * its own transaction), invalid rows are reported with their errors, rows whose email
 * already exists are skipped. Stateless & queue-friendly (see ImportPlayersJob):
 *
 *   $result = $service->import($path, $gym, ['send_invites' => false, 'dry_run' => false]);
 *   // ['created' => 12, 'failed' => [['row' => 4, 'errors' => [...]]], 'skipped' => 1, 'skipped_rows' => [...]]
 */
class PlayerImportService
{
    public const MAX_ROWS = 2000;

    public const CUSTOM_PREFIX = 'custom:';

    public const COLUMNS = [
        'first_name', 'last_name', 'email', 'phone', 'gender', 'date_of_birth', 'height_cm', 'weight_kg', 'status',
        'start_date', 'coach_email', 'experience_level', 'primary_goal', 'tags', 'emergency_contact_name',
        'emergency_contact_phone', 'notes',
    ];

    public const REQUIRED = ['first_name', 'email'];

    public function __construct(private PlayerService $players, private CustomFieldService $customFields)
    {
    }

    /** Header row for the downloadable template (core columns + active player custom fields). */
    public function headers(?int $gymId = null): array
    {
        $custom = $this->customFields->fields('player', $gymId)->keys()->map(fn ($k) => self::CUSTOM_PREFIX.$k);

        return array_merge(self::COLUMNS, $custom->all());
    }

    /** Example row matching headers(). */
    public function sampleRow(?int $gymId = null): array
    {
        $sample = [
            'first_name' => 'Jane', 'last_name' => 'Doe', 'email' => 'jane.doe@example.com', 'phone' => '+15550100',
            'gender' => 'female', 'date_of_birth' => '1995-04-12', 'height_cm' => '168', 'weight_kg' => '62.5',
            'status' => 'active', 'start_date' => now()->toDateString(), 'coach_email' => '', 'experience_level' => 'beginner',
            'primary_goal' => 'general-fitness', 'tags' => 'morning|vip', 'emergency_contact_name' => '',
            'emergency_contact_phone' => '', 'notes' => '',
        ];

        return array_map(fn ($h) => $sample[$h] ?? '', $this->headers($gymId));
    }

    /**
     * @param  array{send_invites?: bool, dry_run?: bool}  $options
     *
     * @throws ValidationException when the file itself is unusable
     */
    public function import(string $path, Gym $gym, array $options = []): array
    {
        [$headers, $rows] = $this->parse($path);

        $missing = array_diff(self::REQUIRED, $headers);
        if ($missing) {
            throw ValidationException::withMessages(['file' => [__('admin.missing_columns', ['columns' => implode(', ', $missing)])]]);
        }

        return tenant()->runAs($gym->id, fn () => $this->process($gym, $headers, $rows, $options));
    }

    private function process(Gym $gym, array $headers, array $rows, array $options): array
    {
        $dryRun = (bool) ($options['dry_run'] ?? false);
        $lookups = $this->lookups($gym);
        $existing = User::whereIn('email', collect($rows)->map(fn ($r) => strtolower(trim($r[array_search('email', $headers, true)] ?? '')))->filter()->all())
            ->pluck('email')->map(fn ($e) => strtolower($e))->flip();

        $result = ['created' => 0, 'failed' => [], 'skipped' => 0, 'skipped_rows' => [], 'dry_run' => $dryRun];
        $seen = [];

        foreach ($rows as $index => $cells) {
            $line = $index + 2; // 1-based + header row
            $row = $this->combine($headers, $cells);
            if (collect($row)->filter(fn ($v) => $v !== '')->isEmpty()) {
                $result['skipped']++;
                $result['skipped_rows'][] = ['row' => $line, 'reason' => 'empty'];
                continue;
            }

            $email = strtolower($row['email'] ?? '');
            if ($email !== '' && $existing->has($email)) {
                $result['skipped']++;
                $result['skipped_rows'][] = ['row' => $line, 'reason' => 'email_exists', 'email' => $email];
                continue;
            }
            if ($email !== '' && isset($seen[$email])) {
                $result['failed'][] = ['row' => $line, 'errors' => ['email' => [__('validation.distinct', ['attribute' => 'email'])]]];
                continue;
            }

            try {
                $data = $this->validateRow($row, $lookups, $gym);
                if (! $dryRun) {
                    $this->players->create($gym, $data + ['send_invite' => (bool) ($options['send_invites'] ?? false)], $data['custom_fields']);
                }
                $seen[$email] = true;
                $result['created']++;
            } catch (ValidationException $e) {
                $result['failed'][] = ['row' => $line, 'errors' => $e->errors()];
            } catch (\Throwable $e) {
                report($e);
                $result['failed'][] = ['row' => $line, 'errors' => ['row' => [__('api.error')]]];
            }
        }

        if (! $dryRun) {
            audit('player.imported', null, ['created' => $result['created'], 'failed' => count($result['failed']), 'skipped' => $result['skipped']]);
        }

        return $result;
    }

    private function validateRow(array $row, array $lookups, Gym $gym): array
    {
        $core = array_intersect_key($row, array_flip(self::COLUMNS));
        $core = array_map(fn ($v) => $v === '' ? null : $v, $core);

        $validator = Validator::make($core, [
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['nullable', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:191'],
            'phone' => ['nullable', 'string', 'max:40'],
            'gender' => ['nullable', Rule::in(PlayerRules::GENDERS)],
            'date_of_birth' => ['nullable', 'date_format:Y-m-d', 'before:today'],
            'height_cm' => ['nullable', 'numeric', 'between:50,260'],
            'weight_kg' => ['nullable', 'numeric', 'between:20,400'],
            'status' => ['nullable', Rule::in(Player::STATUSES)],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'coach_email' => ['nullable', 'email', function ($attr, $value, $fail) use ($lookups) {
                if (! isset($lookups['coaches'][strtolower($value)])) {
                    $fail(__('validation.exists', ['attribute' => 'coach email']));
                }
            }],
            'experience_level' => ['nullable', function ($attr, $value, $fail) use ($lookups) {
                if (! isset($lookups['levels'][Str::lower($value)])) {
                    $fail(__('validation.exists', ['attribute' => 'experience level']));
                }
            }],
            'primary_goal' => ['nullable', function ($attr, $value, $fail) use ($lookups) {
                if (! isset($lookups['goals'][Str::lower($value)])) {
                    $fail(__('validation.exists', ['attribute' => 'primary goal']));
                }
            }],
            'tags' => ['nullable', 'string', 'max:500'],
            'emergency_contact_name' => ['nullable', 'string', 'max:150'],
            'emergency_contact_phone' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $errors = $validator->errors()->toArray();

        $customInput = [];
        foreach ($row as $key => $value) {
            if (str_starts_with($key, self::CUSTOM_PREFIX) && $value !== '') {
                $customKey = substr($key, strlen(self::CUSTOM_PREFIX));
                $customInput[$customKey] = str_contains($value, '|') ? explode('|', $value) : $value;
            }
        }
        // Multiselect values may be a single option without separator.
        $fields = $this->customFields->fields('player', $gym->id);
        foreach ($customInput as $k => $v) {
            if (($fields[$k]->type ?? null) === 'multiselect' && ! is_array($v)) {
                $customInput[$k] = [$v];
            }
        }
        $custom = [];
        try {
            $custom = $this->customFields->validate('player', $customInput, false, $gym->id);
        } catch (ValidationException $e) {
            $errors = array_merge($errors, $e->errors());
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        $data = $validator->validated();

        return [
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'] ?? '',
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'gender' => $data['gender'] ?? null,
            'date_of_birth' => $data['date_of_birth'] ?? null,
            'height_cm' => $data['height_cm'] ?? null,
            'weight_kg' => $data['weight_kg'] ?? null,
            'status' => $data['status'] ?? 'active',
            'start_date' => $data['start_date'] ?? null,
            'coach_id' => isset($data['coach_email']) ? $lookups['coaches'][strtolower($data['coach_email'])] : null,
            'experience_level_id' => isset($data['experience_level']) ? $lookups['levels'][Str::lower($data['experience_level'])] : null,
            'primary_goal_id' => isset($data['primary_goal']) ? $lookups['goals'][Str::lower($data['primary_goal'])] : null,
            'tags' => isset($data['tags']) ? array_values(array_filter(array_map('trim', explode('|', $data['tags'])))) : null,
            'emergency_contact_name' => $data['emergency_contact_name'] ?? null,
            'emergency_contact_phone' => $data['emergency_contact_phone'] ?? null,
            'notes' => $data['notes'] ?? null,
            'custom_fields' => $custom,
        ];
    }

    /** Lookup maps (lowercased slug / any-locale name → id) built once per import. */
    private function lookups(Gym $gym): array
    {
        $map = function (Collection $rows) {
            $out = [];
            foreach ($rows as $row) {
                $out[Str::lower($row->slug)] = $row->id;
                foreach ($row->getTranslations('name') as $name) {
                    $out[Str::lower($name)] ??= $row->id;
                }
            }

            return $out;
        };

        $coaches = Coach::withoutGymScope()->where('coaches.gym_id', $gym->id)
            ->join('users', 'users.id', '=', 'coaches.user_id')
            ->pluck('coaches.id', 'users.email')
            ->mapWithKeys(fn ($id, $email) => [strtolower($email) => $id])
            ->all();

        return [
            'coaches' => $coaches,
            'levels' => $map(ExperienceLevel::query()->get()),
            'goals' => $map(TrainingGoal::query()->get()),
        ];
    }

    /** @return array{0: array<int,string>, 1: array<int, array<int,string>>} */
    private function parse(string $path): array
    {
        $handle = @fopen($path, 'rb');
        if (! $handle) {
            throw ValidationException::withMessages(['file' => [__('admin.invalid_csv')]]);
        }

        try {
            $first = fgets($handle);
            if ($first === false) {
                throw ValidationException::withMessages(['file' => [__('admin.invalid_csv')]]);
            }
            $first = preg_replace('/^\xEF\xBB\xBF/', '', $first);
            $delimiter = substr_count($first, ';') > substr_count($first, ',') ? ';' : ',';
            $headers = array_map(fn ($h) => $this->normalizeHeader($h), str_getcsv(trim($first), $delimiter));
            if (count(array_filter($headers)) === 0) {
                throw ValidationException::withMessages(['file' => [__('admin.invalid_csv')]]);
            }

            $rows = [];
            while (($cells = fgetcsv($handle, 0, $delimiter)) !== false) {
                if ($cells === [null]) {
                    $cells = [''];
                }
                $rows[] = array_map(fn ($c) => trim((string) $c), $cells);
                if (count($rows) > self::MAX_ROWS) {
                    throw ValidationException::withMessages(['file' => [__('admin.too_many_rows', ['max' => self::MAX_ROWS])]]);
                }
            }

            return [$headers, $rows];
        } finally {
            fclose($handle);
        }
    }

    private function normalizeHeader(string $header): string
    {
        $header = strtolower(trim($header));
        if (str_starts_with($header, self::CUSTOM_PREFIX)) {
            return self::CUSTOM_PREFIX.Str::slug(substr($header, strlen(self::CUSTOM_PREFIX)), '_');
        }

        return Str::slug($header, '_');
    }

    private function combine(array $headers, array $cells): array
    {
        $row = [];
        foreach ($headers as $i => $header) {
            if ($header !== '') {
                $row[$header] = $cells[$i] ?? '';
            }
        }

        return $row;
    }
}
