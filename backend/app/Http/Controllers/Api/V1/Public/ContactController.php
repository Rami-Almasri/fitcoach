<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Cms\ContactRequest;
use App\Models\ContactMessage;
use App\Models\User;
use App\Services\Cms\ContentSanitizer;
use App\Services\Notifications\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/** POST /public/contact — throttled (route), honeypot-protected, notifies the gym owner(s) via `contact.received`. */
class ContactController extends ApiController
{
    public function store(ContactRequest $request, NotificationService $notifications): JsonResponse
    {
        // Honeypot filled → pretend success, store nothing.
        if (filled($request->validated('website'))) {
            return $this->created(null, __('cms.contact_received'));
        }

        $message = ContactMessage::create([
            'name' => ContentSanitizer::text($request->validated('name')),
            'email' => strtolower($request->validated('email')),
            'phone' => ContentSanitizer::text($request->validated('phone')),
            'subject' => ContentSanitizer::text($request->validated('subject')),
            'message' => ContentSanitizer::text($request->validated('message')),
            'status' => 'new',
            'ip' => $request->ip(),
            'user_agent' => Str::limit((string) $request->userAgent(), 500, ''),
        ]);

        try {
            $owners = $this->owners();
            if ($owners->isNotEmpty()) {
                $notifications->notify($owners, 'contact.received', [
                    'name' => $message->name,
                    'email' => $message->email,
                    'subject' => $message->subject ?: '-',
                    'message_excerpt' => Str::limit($message->message, 140),
                    'message_id' => $message->id,
                ]);
            }
        } catch (\Throwable $e) {
            Log::warning('contact.received notification failed', ['error' => $e->getMessage()]);
        }

        return $this->created(null, __('cms.contact_received'));
    }

    /** Gym owner role (setting general.owner_role) in the current gym. */
    private function owners()
    {
        $role = settings()->get('general.owner_role', 'Gym Owner');
        try {
            return User::query()->where('gym_id', tenant()->id())->where('status', 'active')->role($role)->limit(10)->get();
        } catch (\Throwable) {
            return collect();
        }
    }
}
