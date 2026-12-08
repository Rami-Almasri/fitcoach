<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Billing\RefundRequest;
use App\Http\Resources\Billing\PaymentResource;
use App\Models\Payment;
use App\Services\Billing\Gateways\GatewayException;
use App\Services\Billing\PaymentService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PaymentController extends ApiController
{
    public function __construct(private PaymentService $payments)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated($this->listQuery($request)->paginate(), PaymentResource::class);
    }

    public function show(int $id): JsonResponse
    {
        $payment = Payment::with(['player.user', 'invoice', 'refunds', 'recorder'])->findOrFail($id);

        return $this->success(PaymentResource::make($payment));
    }

    public function refund(RefundRequest $request, int $id): JsonResponse
    {
        $payment = Payment::findOrFail($id);
        try {
            $this->payments->refund($payment, (float) $request->validated('amount'), $request->validated('reason'), $request->user());
        } catch (GatewayException $e) {
            return $this->error($e->getMessage(), 422, ['amount' => [$e->getMessage()]]);
        }

        return $this->success(PaymentResource::make($payment->fresh(['player.user', 'invoice', 'refunds', 'recorder'])), __('billing.refunded'));
    }

    /** CSV export of payments with the same filters as the list (permission reports.export). */
    public function export(Request $request): StreamedResponse
    {
        $query = $this->listQuery($request)->query()->with(['player.user', 'invoice']);
        $filename = 'payments-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['id', 'paid_at', 'player', 'email', 'invoice', 'amount', 'refunded', 'currency', 'status', 'provider', 'method']);
            $query->chunk(500, function ($rows) use ($out) {
                foreach ($rows as $p) {
                    fputcsv($out, array_map([self::class, 'csvSafe'], [
                        $p->id, $p->paid_at?->toDateTimeString(), $p->player?->user?->name, $p->player?->user?->email,
                        $p->invoice?->number, $p->amount, $p->refunded_amount, $p->currency, $p->status, $p->provider, $p->method,
                    ]));
                }
            });
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Neutralise spreadsheet formula injection. */
    public static function csvSafe(mixed $v): mixed
    {
        return is_string($v) && $v !== '' && in_array($v[0], ['=', '+', '-', '@'], true) ? "'".$v : $v;
    }

    private function listQuery(Request $request): ListQuery
    {
        return ListQuery::for(Payment::query()->with(['player.user', 'invoice']), $request)
            ->tap(fn ($q) => MembershipController::searchPlayer($q, (string) $request->query('search', '')))
            ->filters([
                'status' => 'in',
                'provider' => 'exact',
                'method' => 'exact',
                'player_id' => 'exact',
                'invoice_id' => 'exact',
                'paid_at' => 'date_range',
                'created_at' => 'date_range',
                'amount' => 'number_range',
            ])
            ->sorts(['created_at', 'paid_at', 'amount'], default: '-created_at');
    }
}
