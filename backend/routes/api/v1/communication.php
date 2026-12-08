<?php

use App\Http\Controllers\Api\V1\Admin\NotificationTemplateController;
use App\Http\Controllers\Api\V1\Shared\AnnouncementController;
use App\Http\Controllers\Api\V1\Shared\ConversationController;
use App\Http\Controllers\Api\V1\Shared\MessageController;
use App\Http\Controllers\Api\V1\Shared\NotificationController;
use App\Http\Controllers\Api\V1\Shared\PushSubscriptionController;
use Illuminate\Support\Facades\Route;

/*
| Communication module: messaging, notification center & preferences, push devices,
| notification templates admin, announcements. See docs/modules/communication.md.
*/

Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    // ---- Messaging (feature `messaging`, permission messages.use) ----
    Route::middleware(['feature:messaging', 'permission:messages.use'])->group(function () {
        Route::get('messaging/contacts', [ConversationController::class, 'contacts']);
        Route::get('messages/unread-count', [MessageController::class, 'unreadCount']);

        Route::get('conversations', [ConversationController::class, 'index']);
        Route::post('conversations', [ConversationController::class, 'store']);
        Route::post('conversations/group', [ConversationController::class, 'storeGroup']);
        Route::get('conversations/{conversation}', [ConversationController::class, 'show'])->whereNumber('conversation');
        Route::patch('conversations/{conversation}', [ConversationController::class, 'update'])->whereNumber('conversation');
        Route::post('conversations/{conversation}/participants', [ConversationController::class, 'addParticipants'])->whereNumber('conversation');
        Route::delete('conversations/{conversation}/participants/{userId}', [ConversationController::class, 'removeParticipant'])
            ->whereNumber('conversation')->whereNumber('userId');
        Route::post('conversations/{conversation}/mute', [ConversationController::class, 'mute'])->whereNumber('conversation');
        Route::post('conversations/{conversation}/read', [ConversationController::class, 'read'])->whereNumber('conversation');

        Route::get('conversations/{conversation}/messages', [MessageController::class, 'index'])->whereNumber('conversation');
        Route::post('conversations/{conversation}/messages', [MessageController::class, 'store'])
            ->whereNumber('conversation')->middleware('throttle:uploads');
        Route::put('messages/{message}', [MessageController::class, 'update'])->whereNumber('message');
        Route::delete('messages/{message}', [MessageController::class, 'destroy'])->whereNumber('message');
    });

    // ---- Notification center (every authenticated user) ----
    Route::prefix('notifications')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('unread-count', [NotificationController::class, 'unreadCount']);
        Route::post('read-all', [NotificationController::class, 'readAll']);
        Route::get('preferences', [NotificationController::class, 'preferences']);
        Route::put('preferences', [NotificationController::class, 'updatePreferences']);
        Route::post('{id}/read', [NotificationController::class, 'read'])->whereUuid('id');
        Route::delete('{id}', [NotificationController::class, 'destroy'])->whereUuid('id');
    });

    // ---- Push devices ----
    Route::prefix('push')->group(function () {
        Route::get('config', [PushSubscriptionController::class, 'config']);
        Route::get('subscriptions', [PushSubscriptionController::class, 'index']);
        Route::post('subscriptions', [PushSubscriptionController::class, 'store']);
        Route::delete('subscriptions/{id}', [PushSubscriptionController::class, 'destroy'])->whereNumber('id');
        Route::post('unsubscribe', [PushSubscriptionController::class, 'unsubscribe']);
    });

    // ---- Announcements (permission announcements.send) ----
    Route::middleware('permission:announcements.send')->prefix('announcements')->group(function () {
        Route::get('/', [AnnouncementController::class, 'index']);
        Route::post('/', [AnnouncementController::class, 'store']);
        Route::get('{announcement}', [AnnouncementController::class, 'show'])->whereNumber('announcement');
        Route::put('{announcement}', [AnnouncementController::class, 'update'])->whereNumber('announcement');
        Route::delete('{announcement}', [AnnouncementController::class, 'destroy'])->whereNumber('announcement');
        Route::post('{announcement}/send', [AnnouncementController::class, 'send'])->whereNumber('announcement');
        Route::get('{announcement}/recipients-count', [AnnouncementController::class, 'recipientsCount'])->whereNumber('announcement');
    });

    // ---- Admin: notification templates (permission notifications.manage) ----
    Route::prefix('admin/notification-templates')
        ->middleware(['permission:portal.admin', 'permission:notifications.manage'])
        ->group(function () {
            Route::get('/', [NotificationTemplateController::class, 'index']);
            Route::get('events', [NotificationTemplateController::class, 'events']);
            Route::post('preview', [NotificationTemplateController::class, 'previewDraft'])->name('notification-templates.preview-draft');
            Route::post('/', [NotificationTemplateController::class, 'store']);
            Route::get('{notificationTemplate}', [NotificationTemplateController::class, 'show'])->whereNumber('notificationTemplate');
            Route::put('{notificationTemplate}', [NotificationTemplateController::class, 'update'])->whereNumber('notificationTemplate');
            Route::delete('{notificationTemplate}', [NotificationTemplateController::class, 'destroy'])->whereNumber('notificationTemplate');
            Route::post('{notificationTemplate}/customize', [NotificationTemplateController::class, 'customize'])->whereNumber('notificationTemplate');
            Route::post('{notificationTemplate}/reset', [NotificationTemplateController::class, 'reset'])->whereNumber('notificationTemplate');
            Route::get('{notificationTemplate}/preview', [NotificationTemplateController::class, 'preview'])->whereNumber('notificationTemplate');
        });
});
