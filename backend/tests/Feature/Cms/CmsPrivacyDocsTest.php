<?php

namespace Tests\Feature\Cms;

use App\Models\DataExport;
use App\Models\User;
use App\Services\Privacy\ConsentService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CmsPrivacyDocsTest extends TestCase
{
    use CmsTestHelpers;

    public function test_data_export_job_produces_file_and_signed_url(): void
    {
        Storage::fake('local');
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        app(ConsentService::class)->record($player, 'terms');

        $this->actingAsUser($player)->postJson('/api/v1/me/data-export')->assertStatus(202);
        $this->postJson('/api/v1/me/data-export')->assertStatus(202); // previous one already finished (sync queue)

        $list = $this->getJson('/api/v1/me/data-exports')->assertOk();
        $list->assertJsonPath('data.0.status', 'ready');
        $url = $list->json('data.0.download_url');
        $this->assertNotNull($url);
        $this->assertStringContainsString('signature=', $url);

        $export = DataExport::where('user_id', $player->id)->latest('id')->first();
        Storage::disk('local')->assertExists($export->path);

        $this->app['auth']->forgetGuards();
        $download = $this->get($url)->assertOk();
        $this->assertStringContainsString('attachment', $download->headers->get('Content-Disposition'));

        // Content: account without password, consents included.
        $zip = new \ZipArchive();
        $tmp = tempnam(sys_get_temp_dir(), 't');
        file_put_contents($tmp, Storage::disk('local')->get($export->path));
        $zip->open($tmp);
        $data = json_decode($zip->getFromName('data.json'), true);
        $zip->close();
        @unlink($tmp);
        $this->assertSame($player->email, $data['account']['email']);
        $this->assertArrayNotHasKey('password', $data['account']);
        $this->assertSame('terms', $data['data']['consents'][0]['type']);

        // Tampered link rejected; another user's export not listed.
        $this->get(str_replace('signature=', 'signature=x', $url))->assertStatus(403);
        $this->actingAsUser($this->playerOf($gym))->getJson('/api/v1/me/data-exports')->assertJsonCount(0, 'data');
    }

    public function test_deletion_request_cancel_and_anonymization_command(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $email = $player->email;

        $this->actingAsUser($player)->postJson('/api/v1/me/delete-account', ['password' => 'wrong', 'confirm' => true])->assertStatus(422);
        $this->postJson('/api/v1/me/delete-account', ['password' => 'password'])->assertStatus(422);
        $this->postJson('/api/v1/me/delete-account', ['password' => 'password', 'confirm' => true])->assertOk()
            ->assertJsonPath('data.retention_days', 30);
        $player->refresh();
        $this->assertNotNull($player->deletion_requested_at);
        $this->assertSame('deactivated', $player->status);
        $this->assertSame(0, $player->tokens()->count());

        // Cancel restores the account.
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/v1/privacy/cancel-deletion', ['email' => $email, 'password' => 'password'])->assertOk();
        $this->assertSame('active', $player->fresh()->status);

        // Request again, then run the command after the retention window.
        $this->actingAsUser($player->fresh())->postJson('/api/v1/me/delete-account', ['password' => 'password', 'confirm' => true])->assertOk();
        $this->artisan('privacy:process-deletions')->assertSuccessful();
        $this->assertSame($email, User::withTrashed()->find($player->id)->email); // still inside retention window

        DB::table('privacy_deletions')->where('user_id', $player->id)->update(['requested_at' => now()->subDays(31)]);
        $this->artisan('privacy:process-deletions')->assertSuccessful();

        $anon = User::withTrashed()->find($player->id);
        $this->assertNotSame($email, $anon->email);
        $this->assertStringEndsWith('@anonymized.invalid', $anon->email);
        $this->assertSame('Deleted User', $anon->name);
        $this->assertNull($anon->phone);
        $this->assertTrue($anon->trashed());
        $this->assertNotNull(DB::table('privacy_deletions')->where('user_id', $player->id)->value('processed_at'));
        $this->assertNull(DB::table('players')->where('user_id', $player->id)->value('date_of_birth'));
    }

    public function test_consents_endpoints(): void
    {
        $gym = $this->makeGym();
        $player = $this->playerOf($gym);
        $this->actingAsUser($player)->getJson('/api/v1/me/consents')->assertOk()->assertJsonPath('data.marketing.granted', false);
        $this->postJson('/api/v1/me/consents', ['type' => 'marketing', 'accepted' => true])->assertOk()->assertJsonPath('data.marketing.granted', true);
        $this->postJson('/api/v1/me/consents', ['type' => 'marketing', 'accepted' => false])->assertOk()->assertJsonPath('data.marketing.granted', false);
        $this->postJson('/api/v1/me/consents', ['type' => 'nope', 'accepted' => true])->assertStatus(422);
    }

    public function test_openapi_command_generates_valid_json(): void
    {
        $path = storage_path('framework/testing/openapi-test.json');
        $this->artisan('fitcoach:openapi', ['--output' => $path])->assertSuccessful();

        $spec = json_decode(file_get_contents($path), true);
        $this->assertSame(JSON_ERROR_NONE, json_last_error());
        $this->assertSame('3.1.0', $spec['openapi']);
        $this->assertArrayHasKey('/admin/cms/pages', $spec['paths']);
        $this->assertArrayHasKey('/public/pages/{slug}', $spec['paths']);
        $store = $spec['paths']['/admin/cms/pages']['post'];
        $this->assertSame([['bearerAuth' => []]], $store['security']);
        $this->assertContains('cms.manage', $store['x-permissions']);
        $this->assertContains('slug', $store['requestBody']['content']['application/json']['schema']['required']);
        $this->assertSame('#/components/responses/Paginated', $spec['paths']['/admin/cms/pages']['get']['responses']['200']['$ref']);
        @unlink($path);

        $this->getJson('/api/v1/docs/openapi.json')->assertOk()->assertJsonPath('openapi', '3.1.0');
    }
}
