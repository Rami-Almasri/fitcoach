<?php

namespace App\Services\Admin;

use App\Models\Player;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Streams players as CSV (chunked; memory-safe for large gyms; CSV-injection safe). */
class PlayerExportService
{
    public const COLUMNS = [
        'id', 'first_name', 'last_name', 'email', 'phone', 'status', 'coach', 'coach_email', 'experience_level',
        'primary_goal', 'gender', 'date_of_birth', 'height_cm', 'weight_kg', 'start_date', 'tags',
        'emergency_contact_name', 'emergency_contact_phone', 'last_activity_at', 'created_at',
    ];

    public function stream(Builder $query, string $filename): StreamedResponse
    {
        $query->with(['user', 'coach.user', 'experienceLevel', 'primaryGoal']);

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'wb');
            fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM for spreadsheet apps
            fputcsv($out, self::COLUMNS);

            $query->chunk(500, function ($players) use ($out) {
                foreach ($players as $player) {
                    fputcsv($out, array_map([$this, 'safe'], $this->row($player)));
                }
                flush();
            });
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-store',
        ]);
    }

    public function row(Player $p): array
    {
        return [
            $p->id,
            $p->user?->first_name,
            $p->user?->last_name,
            $p->user?->email,
            $p->user?->phone,
            $p->status,
            $p->coach?->user?->name,
            $p->coach?->user?->email,
            $p->experienceLevel?->name,
            $p->primaryGoal?->name,
            $p->gender,
            $p->date_of_birth?->toDateString(),
            $p->height_cm,
            $p->weight_kg,
            $p->start_date?->toDateString(),
            implode('|', $p->tags ?? []),
            $p->emergency_contact_name,
            $p->emergency_contact_phone,
            $p->last_activity_at?->toIso8601String(),
            $p->created_at?->toIso8601String(),
        ];
    }

    /** Neutralize spreadsheet formula injection. */
    public function safe(mixed $value): string
    {
        $value = (string) ($value ?? '');

        return $value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true) && ! is_numeric($value)
            ? "'".$value
            : $value;
    }
}
