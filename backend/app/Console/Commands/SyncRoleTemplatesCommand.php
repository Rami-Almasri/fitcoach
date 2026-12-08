<?php

namespace App\Console\Commands;

use App\Models\Gym;
use App\Models\Role;
use App\Services\Gyms\GymProvisioningService;
use Illuminate\Console\Command;
use Spatie\Permission\PermissionRegistrar;

/**
 * After new permission keys ship, give existing gym roles the permissions their template gained.
 * Additive only: permissions an admin removed from a gym role on purpose are NOT re-added unless
 * they are new to the template since that role was created; custom grants are never revoked.
 */
class SyncRoleTemplatesCommand extends Command
{
    protected $signature = 'fitcoach:sync-role-templates {--gym= : Limit to one gym id} {--create-missing : Also create template roles a gym does not have yet}';

    protected $description = 'Add newly introduced template permissions to existing gym roles (never removes permissions)';

    public function handle(GymProvisioningService $provisioner): int
    {
        $teamKey = config('permission.column_names.team_foreign_key');
        $templates = Role::with('permissions')->whereNull($teamKey)->get();
        $gyms = Gym::query()->when($this->option('gym'), fn ($q, $id) => $q->whereKey($id))->get();

        foreach ($gyms as $gym) {
            $added = 0;
            foreach ($templates as $template) {
                $role = Role::with('permissions')->where($teamKey, $gym->id)->where('name', $template->name)->first();
                if (! $role) {
                    if ($this->option('create-missing')) {
                        $provisioner->cloneRoleTemplates($gym);
                    }
                    continue;
                }
                $missing = $template->permissions->pluck('name')->diff($role->permissions->pluck('name'));
                // Only permissions created after the gym role was created count as "new" (respect deliberate removals).
                $new = $template->permissions->filter(fn ($p) => $missing->contains($p->name) && $p->created_at && $p->created_at->gt($role->created_at));
                if ($new->isNotEmpty()) {
                    $role->givePermissionTo($new);
                    $added += $new->count();
                }
            }
            $this->line("{$gym->slug}: {$added} permission grant(s) added");
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();

        return self::SUCCESS;
    }
}
