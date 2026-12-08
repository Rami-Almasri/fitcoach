<?php

namespace App\Services\Dashboard;

use App\Models\User;

/** Optional: widgets implementing this are only included when canView() is true. */
interface AuthorizesDashboardWidget
{
    public function canView(User $user): bool;
}
