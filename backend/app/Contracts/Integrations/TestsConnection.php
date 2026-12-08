<?php

namespace App\Contracts\Integrations;

/** Integration drivers that can perform a live connection test with given credentials. */
interface TestsConnection
{
    /** @return array{ok: bool, message: string} */
    public function testConnection(array $credentials, array $settings = []): array;
}
