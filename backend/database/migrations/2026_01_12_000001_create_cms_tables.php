<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** CMS & public website: pages + sections, FAQs, blog, contact inbox. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cms_pages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->string('slug', 160);
            $table->json('title');                                   // translatable
            $table->string('type', 16)->default('page')->index();    // page | home | legal | landing
            $table->string('template', 64)->nullable();
            $table->string('status', 16)->default('draft')->index(); // draft | published | archived
            $table->timestamp('published_at')->nullable()->index();
            $table->json('seo')->nullable();                         // {title:{en,ar}, description:{..}, og_title, og_description, og_image_path, canonical, noindex}
            $table->boolean('show_in_nav')->default(false);
            $table->string('nav_location', 16)->default('header');   // header | footer | both
            $table->unsignedInteger('nav_order')->default(0);
            $table->string('preview_token', 64)->nullable()->unique();
            $table->timestamp('preview_expires_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
            $table->index(['gym_id', 'show_in_nav', 'nav_order']);
        });

        Schema::create('cms_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('page_id')->constrained('cms_pages')->cascadeOnDelete();
            $table->string('type', 24)->index();
            $table->unsignedInteger('order')->default(0);
            $table->boolean('is_visible')->default(true);
            $table->json('data')->nullable();
            $table->timestamps();
            $table->index(['page_id', 'order']);
        });

        Schema::create('faq_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->string('slug', 120);
            $table->json('name');
            $table->unsignedInteger('order')->default(0);
            $table->timestamps();
            $table->unique(['gym_id', 'slug']);
        });

        Schema::create('faqs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('faq_categories')->nullOnDelete();
            $table->json('question');
            $table->json('answer');
            $table->unsignedInteger('order')->default(0);
            $table->string('status', 16)->default('published')->index(); // draft | published
            $table->timestamps();
            $table->index(['gym_id', 'category_id', 'order']);
        });

        Schema::create('blog_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->string('slug', 120);
            $table->json('name');
            $table->json('description')->nullable();
            $table->unsignedInteger('order')->default(0);
            $table->timestamps();
            $table->unique(['gym_id', 'slug']);
        });

        Schema::create('blog_tags', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->string('slug', 120);
            $table->json('name');
            $table->timestamps();
            $table->unique(['gym_id', 'slug']);
        });

        Schema::create('blog_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('blog_categories')->nullOnDelete();
            $table->string('slug', 160);
            $table->json('title');
            $table->json('excerpt')->nullable();
            $table->json('content')->nullable();     // markdown per locale, HTML stripped
            $table->json('seo')->nullable();
            $table->foreignId('cover_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('status', 16)->default('draft')->index(); // draft | scheduled | published | archived
            $table->timestamp('published_at')->nullable()->index();
            $table->unsignedSmallInteger('reading_minutes')->default(1);
            $table->unsignedInteger('views_count')->default(0);
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['gym_id', 'slug']);
            $table->index(['gym_id', 'status', 'published_at']);
        });

        Schema::create('blog_post_tag', function (Blueprint $table) {
            $table->foreignId('blog_post_id')->constrained()->cascadeOnDelete();
            $table->foreignId('blog_tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['blog_post_id', 'blog_tag_id']);
        });

        Schema::create('contact_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('email');
            $table->string('phone', 40)->nullable();
            $table->string('subject', 200)->nullable();
            $table->text('message');
            $table->string('status', 16)->default('new')->index(); // new | read | archived
            $table->string('ip', 45)->nullable();
            $table->string('user_agent', 512)->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
            $table->index(['gym_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_messages');
        Schema::dropIfExists('blog_post_tag');
        Schema::dropIfExists('blog_posts');
        Schema::dropIfExists('blog_tags');
        Schema::dropIfExists('blog_categories');
        Schema::dropIfExists('faqs');
        Schema::dropIfExists('faq_categories');
        Schema::dropIfExists('cms_sections');
        Schema::dropIfExists('cms_pages');
    }
};
