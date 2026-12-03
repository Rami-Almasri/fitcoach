<?php

namespace App\Support\Listing;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Safe server-side listing: whitelisted search columns, filters and sorts.
 * Query string: ?search=foo&filter[status]=active&filter[created_at][from]=2026-01-01&sort=-created_at&page=2&per_page=20
 */
class ListQuery
{
    public const DEFAULT_PER_PAGE = 20;

    public const MAX_PER_PAGE = 100;

    private function __construct(private Builder $query, private Request $request)
    {
    }

    public static function for(Builder $query, Request $request): self
    {
        return new self($query, $request);
    }

    /** @param array<int,string> $columns  plain columns or "relation.column" */
    public function search(array $columns): self
    {
        $term = trim((string) $this->request->query('search', ''));
        if ($term === '' || empty($columns)) {
            return $this;
        }
        $term = Str::limit($term, 100, '');
        $like = '%'.addcslashes($term, '%_\\').'%';

        $this->query->where(function (Builder $q) use ($columns, $like) {
            foreach ($columns as $column) {
                if (str_contains($column, '.')) {
                    [$relation, $field] = explode('.', $column, 2);
                    $q->orWhereHas($relation, fn (Builder $r) => $r->where($field, 'like', $like));
                } else {
                    $q->orWhere($q->getModel()->qualifyColumn($column), 'like', $like);
                }
            }
        });

        return $this;
    }

    /**
     * @param  array<string,string|\Closure>  $allowed  field => 'exact'|'in'|'bool'|'date_range'|'number_range'|'null'|Closure(Builder,$value)
     */
    public function filters(array $allowed): self
    {
        $filters = $this->request->query('filter', []);
        if (! is_array($filters)) {
            return $this;
        }

        foreach ($allowed as $field => $type) {
            if (! array_key_exists($field, $filters)) {
                continue;
            }
            $value = $filters[$field];
            if ($value === '' || $value === null || $value === []) {
                continue;
            }
            $column = $this->query->getModel()->qualifyColumn($field);

            if ($type instanceof \Closure) {
                $type($this->query, $value);
                continue;
            }

            match ($type) {
                'exact' => is_array($value) ? $this->query->whereIn($column, $value) : $this->query->where($column, $value),
                'in' => $this->query->whereIn($column, is_array($value) ? $value : explode(',', (string) $value)),
                'bool' => $this->query->where($column, filter_var($value, FILTER_VALIDATE_BOOLEAN)),
                'null' => filter_var($value, FILTER_VALIDATE_BOOLEAN) ? $this->query->whereNull($column) : $this->query->whereNotNull($column),
                'date_range' => $this->range($column, $value, true),
                'number_range' => $this->range($column, $value, false),
                default => null,
            };
        }

        return $this;
    }

    /** @param array<int,string>|array<string,string|\Closure> $allowed  sortable keys (or key => column / closure) */
    public function sorts(array $allowed, string $default = '-created_at'): self
    {
        $sort = (string) $this->request->query('sort', $default);
        $desc = str_starts_with($sort, '-');
        $key = ltrim($sort, '-');

        $map = [];
        foreach ($allowed as $k => $v) {
            is_int($k) ? $map[$v] = $v : $map[$k] = $v;
        }

        if (! isset($map[$key])) {
            $desc = str_starts_with($default, '-');
            $key = ltrim($default, '-');
        }
        $target = $map[$key] ?? $key;

        if ($target instanceof \Closure) {
            $target($this->query, $desc ? 'desc' : 'asc');
        } else {
            $this->query->orderBy($this->query->getModel()->qualifyColumn($target), $desc ? 'desc' : 'asc');
        }
        // Stable ordering for pagination.
        $this->query->orderBy($this->query->getModel()->getQualifiedKeyName(), $desc ? 'desc' : 'asc');

        return $this;
    }

    public function withTrashed(bool $onlyTrashed = false): self
    {
        if ($onlyTrashed && method_exists($this->query->getModel(), 'bootSoftDeletes')) {
            $this->query->onlyTrashed();
        }

        return $this;
    }

    public function tap(callable $callback): self
    {
        $callback($this->query);

        return $this;
    }

    public function query(): Builder
    {
        return $this->query;
    }

    public function paginate(): LengthAwarePaginator
    {
        $perPage = (int) $this->request->query('per_page', self::DEFAULT_PER_PAGE);
        $perPage = max(1, min(self::MAX_PER_PAGE, $perPage));

        return $this->query->paginate($perPage)->withQueryString();
    }

    private function range(string $column, mixed $value, bool $dates): void
    {
        if (! is_array($value)) {
            return;
        }
        $from = $value['from'] ?? null;
        $to = $value['to'] ?? null;
        if ($from !== null && $from !== '') {
            $dates ? $this->query->whereDate($column, '>=', $from) : $this->query->where($column, '>=', (float) $from);
        }
        if ($to !== null && $to !== '') {
            $dates ? $this->query->whereDate($column, '<=', $to) : $this->query->where($column, '<=', (float) $to);
        }
    }
}
