<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Additive (CMS module): public-profile fields on the core `coaches` table. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('coaches', function (Blueprint $table) {
            if (! Schema::hasColumn('coaches', 'show_contact')) {
                $table->boolean('show_contact')->default(false)->after('is_public');
            }
            if (! Schema::hasColumn('coaches', 'headline')) {
                $table->json('headline')->nullable()->after('specialization'); // translatable {en, ar}
            }
        });
    }

    public function down(): void
    {
        Schema::table('coaches', function (Blueprint $table) {
            foreach (['show_contact', 'headline'] as $col) {
                if (Schema::hasColumn('coaches', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
