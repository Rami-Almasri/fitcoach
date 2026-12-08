<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}" dir="{{ app()->getLocale() === 'ar' ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="utf-8">
    <title>{{ $invoice->number ?? ('#'.$invoice->id) }} — {{ $branding['app_name'] ?? $gym?->name }}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
        :root { --primary: {{ $branding['primary_color'] ?? '#111827' }}; }
        * { box-sizing: border-box; }
        body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #111827; margin: 0; padding: 32px; background: #fff; }
        .sheet { max-width: 820px; margin: 0 auto; }
        header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 4px solid var(--primary); padding-bottom: 16px; }
        header img { max-height: 64px; max-width: 220px; }
        h1 { margin: 0; font-size: 28px; color: var(--primary); }
        .muted { color: #6b7280; font-size: 13px; }
        .meta { display: flex; justify-content: space-between; gap: 24px; margin: 24px 0; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; font-size: 14px; }
        th, td { padding: 10px 8px; border-bottom: 1px solid #e5e7eb; text-align: start; }
        th { background: #f9fafb; font-weight: 600; }
        td.num, th.num { text-align: end; white-space: nowrap; }
        .totals { margin-top: 16px; margin-inline-start: auto; width: 320px; font-size: 14px; }
        .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
        .totals .grand { font-weight: 700; font-size: 18px; border-top: 2px solid #111827; margin-top: 6px; padding-top: 10px; }
        .status { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; background: #f3f4f6; }
        .status.paid { background: #dcfce7; color: #166534; }
        .status.void { background: #fee2e2; color: #991b1b; }
        footer { margin-top: 40px; font-size: 12px; color: #6b7280; }
        @media print { body { padding: 0; } .no-print { display: none; } }
    </style>
</head>
<body>
<div class="sheet">
    <p class="no-print" style="text-align:end"><button onclick="window.print()">Print / Save as PDF</button></p>
    <header>
        <div>
            @if($logo)<img src="{{ $logo }}" alt="{{ $gym?->name }}">@else<h2 style="margin:0">{{ $branding['app_name'] ?? $gym?->name }}</h2>@endif
            <div class="muted">{{ $gym?->address }} {{ $gym?->city }} {{ $gym?->country }}</div>
            <div class="muted">{{ $gym?->email }} {{ $gym?->phone }}</div>
        </div>
        <div style="text-align:end">
            <h1>{{ $invoice->number ?? __('Draft') }}</h1>
            <span class="status {{ $invoice->status }}">{{ $invoice->status }}</span>
        </div>
    </header>

    <div class="meta">
        <div>
            <div class="muted">Bill to</div>
            <strong>{{ $invoice->player?->user?->name }}</strong><br>
            <span class="muted">{{ $invoice->player?->user?->email }}</span>
        </div>
        <div style="text-align:end">
            <div><span class="muted">Issue date:</span> {{ $invoice->issue_date?->toDateString() ?? '—' }}</div>
            <div><span class="muted">Due date:</span> {{ $invoice->due_date?->toDateString() ?? '—' }}</div>
            @if($invoice->paid_at)<div><span class="muted">Paid:</span> {{ $invoice->paid_at->toDateString() }}</div>@endif
        </div>
    </div>

    <table>
        <thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Total</th></tr></thead>
        <tbody>
        @foreach($invoice->items as $item)
            <tr>
                <td>{{ $item->description }}</td>
                <td class="num">{{ rtrim(rtrim(number_format((float) $item->quantity, 2), '0'), '.') }}</td>
                <td class="num">{{ number_format((float) $item->unit_price, 2) }} {{ $invoice->currency }}</td>
                <td class="num">{{ number_format((float) $item->total, 2) }} {{ $invoice->currency }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>

    <div class="totals">
        <div><span>Subtotal</span><span>{{ number_format((float) $invoice->subtotal, 2) }} {{ $invoice->currency }}</span></div>
        @if((float) $invoice->discount_total > 0)
            <div><span>Discount @if($invoice->coupon)({{ $invoice->coupon->code }})@endif</span><span>-{{ number_format((float) $invoice->discount_total, 2) }} {{ $invoice->currency }}</span></div>
        @endif
        @if((float) $invoice->tax_total > 0)
            <div><span>Tax ({{ rtrim(rtrim(number_format((float) $invoice->tax_percent, 2), '0'), '.') }}%)</span><span>{{ number_format((float) $invoice->tax_total, 2) }} {{ $invoice->currency }}</span></div>
        @endif
        <div class="grand"><span>Total</span><span>{{ number_format((float) $invoice->total, 2) }} {{ $invoice->currency }}</span></div>
        <div><span>Paid</span><span>{{ number_format((float) $invoice->amount_paid, 2) }} {{ $invoice->currency }}</span></div>
        <div><strong>Balance due</strong><strong>{{ number_format($invoice->balance(), 2) }} {{ $invoice->currency }}</strong></div>
    </div>

    @if($invoice->notes)<p style="margin-top:24px">{{ $invoice->notes }}</p>@endif
    <footer>{{ $branding['app_name'] ?? $gym?->name }} · {{ $branding['support_email'] ?? $gym?->email }}</footer>
</div>
</body>
</html>
