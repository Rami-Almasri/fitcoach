<?php

use App\Providers\AppServiceProvider;

return [
    AppServiceProvider::class,
    App\Providers\AdminModuleServiceProvider::class,
    App\Providers\CommunicationServiceProvider::class,
    App\Providers\BillingServiceProvider::class,
];
