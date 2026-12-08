<?php

namespace App\Services\Privacy;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Resolves config('fitcoach_privacy.tables') into owner-scoped queries (missing tables/columns are skipped). */
class PrivacyRegistry
{
    public function tables(): array
    {
        return config('fitcoach_privacy.tables', []);
    }

    public function playerIds(int $userId): array
    {
        return Schema::hasTable('players')
            ? DB::table('players')->where('user_id', $userId)->pluck('id')->all()
            : [];
    }

    /** Query builder for the user's rows in $table, or null when not applicable. */
    public function query(string $table, int $userId, array $playerIds, int $depth = 0): ?Builder
    {
        $entry = $this->tables()[$table] ?? null;
        if (! $entry || $depth > 4 || ! Schema::hasTable($table)) {
            return null;
        }

        if (isset($entry['through'])) {
            $parent = $entry['through']['table'];
            $fk = $entry['through']['foreign_key'];
            $parentQuery = $this->query($parent, $userId, $playerIds, $depth + 1);
            if (! $parentQuery || ! Schema::hasColumn($table, $fk)) {
                return null;
            }

            return DB::table($table)->whereIn($fk, $parentQuery->select("{$parent}.id"));
        }

        $owner = $entry['owner'] ?? 'user';
        $column = $entry['column'] ?? ($owner === 'user' ? 'user_id' : 'player_id');
        if (! Schema::hasColumn($table, $column)) {
            return null;
        }
        $ids = $owner === 'user' ? [$userId] : $playerIds;
        if (! $ids) {
            return null;
        }
        $query = DB::table($table)->whereIn("{$table}.{$column}", $ids);
        foreach ($entry['morph'] ?? [] as $col => $value) {
            if (! Schema::hasColumn($table, $col)) {
                return null;
            }
            $query->where("{$table}.{$col}", $value);
        }

        return $query;
    }
}
