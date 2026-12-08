<?php

namespace App\Contracts\Integrations;

/** Outbound messaging (WhatsApp Cloud API, SMS). NOT IMPLEMENTED yet — see docs/modules/integrations.md. */
interface MessagingProvider
{
    public function key(): string;

    /** Send a pre-approved template message; returns the provider message id. */
    public function sendTemplate(string $to, string $template, string $locale, array $variables = []): string;

    /** Send free text (only allowed inside the provider's customer-service window). */
    public function sendText(string $to, string $text): string;
}
