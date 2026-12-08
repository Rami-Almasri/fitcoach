<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\ApiController;
use App\Http\Requests\Billing\InvoiceRequest;
use App\Http\Requests\Billing\RecordPaymentRequest;
use App\Http\Resources\Billing\InvoiceResource;
use App\Http\Resources\Billing\PaymentResource;
use App\Models\Invoice;
use App\Services\Billing\InvoiceService;
use App\Services\Billing\PaymentService;
use App\Support\Listing\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\ValidationException;

class InvoiceController extends ApiController
{
    public function __construct(private InvoiceService $invoices, private PaymentService $payments)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $q = ListQuery::for(Invoice::query()->with(['player.user', 'coupon']), $request)
            ->tap(function ($q) use ($request) {
                $term = trim((string) $request->query('search', ''));
                if ($term !== '') {
                    $q->where(fn ($w) => $w->where('number', 'like', '%'.addcslashes($term, '%_\\').'%')
                        ->orWhereHas('player.user', fn ($u) => $u->where('name', 'like', '%'.addcslashes($term, '%_\\').'%')
                            ->orWhere('email', 'like', '%'.addcslashes($term, '%_\\').'%')));
                }
            })
            ->filters(['status' => 'in', 'player_id' => 'exact', 'membership_id' => 'exact', 'issue_date' => 'date_range', 'due_date' => 'date_range'])
            ->sorts(['created_at', 'issue_date', 'due_date', 'total', 'number'], default: '-created_at');

        return $this->paginated($q->paginate(), InvoiceResource::class);
    }

    public function store(InvoiceRequest $request): JsonResponse
    {
        $invoice = $this->invoices->create($request->validated(), $request->user()->id);

        return $this->created(InvoiceResource::make($invoice->load(['player.user', 'items'])));
    }

    public function show(int $id): JsonResponse
    {
        return $this->success(InvoiceResource::make($this->find($id)));
    }

    public function update(InvoiceRequest $request, int $id): JsonResponse
    {
        $invoice = $this->invoices->updateDraft(Invoice::findOrFail($id), $request->validated());

        return $this->success(InvoiceResource::make($invoice->load(['player.user', 'items'])), __('api.updated'));
    }

    public function destroy(int $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        if ($invoice->status !== 'draft') {
            throw ValidationException::withMessages(['status' => [__('billing.invoice_not_draft')]]);
        }
        $invoice->delete();

        return $this->noContent();
    }

    public function finalize(int $id): JsonResponse
    {
        $this->invoices->finalize(Invoice::findOrFail($id));

        return $this->success(InvoiceResource::make($this->find($id)), __('api.saved'));
    }

    public function void(int $id): JsonResponse
    {
        $this->invoices->void(Invoice::findOrFail($id));

        return $this->success(InvoiceResource::make($this->find($id)), __('api.saved'));
    }

    public function uncollectible(int $id): JsonResponse
    {
        $this->invoices->markUncollectible(Invoice::findOrFail($id));

        return $this->success(InvoiceResource::make($this->find($id)), __('api.saved'));
    }

    /** Record a staff-confirmed manual payment. Header `Idempotency-Key` makes retries safe. */
    public function recordPayment(RecordPaymentRequest $request, int $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        $data = $request->validated();
        $data['amount'] ??= $invoice->balance();
        $key = $request->header('Idempotency-Key');
        if ($key !== null && (strlen($key) < 8 || strlen($key) > 255)) {
            throw ValidationException::withMessages(['idempotency_key' => ['Idempotency-Key must be 8-255 characters.']]);
        }

        [$payment, $created] = $this->payments->recordManualPayment($invoice, $data, $key, $request->user());

        return $this->success([
            'payment' => PaymentResource::make($payment->load(['invoice', 'player.user']))->resolve($request),
            'invoice' => InvoiceResource::make($this->find($id))->resolve($request),
            'replayed' => ! $created,
        ], __('billing.payment_recorded'), $created ? 201 : 200);
    }

    /** Print-ready branded HTML (browser "Save as PDF"). */
    public function print(int $id): Response
    {
        return self::renderPrint($this->find($id));
    }

    public static function renderPrint(Invoice $invoice): Response
    {
        $gym = tenant()->gym() ?? \App\Models\Gym::find($invoice->gym_id);

        return response()->view('billing.invoice', [
            'invoice' => $invoice,
            'gym' => $gym,
            'branding' => $gym?->resolvedBranding() ?? [],
            'logo' => $gym?->fileUrl($gym->logo_path),
        ])->header('Content-Type', 'text/html; charset=UTF-8');
    }

    private function find(int $id): Invoice
    {
        return Invoice::with(['player.user', 'items', 'coupon', 'payments.refunds'])->findOrFail($id);
    }
}
