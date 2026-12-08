{{-- Branded transactional e-mail. All dynamic values are escaped; body is plain text (newlines preserved). --}}
<!DOCTYPE html>
<html lang="{{ $branding['locale'] }}" dir="{{ $branding['dir'] }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>{{ $subject }}</title>
</head>
@php($align = $branding['dir'] === 'rtl' ? 'right' : 'left')
<body style="margin:0;padding:0;background:#f4f5f7;font-family:-apple-system,'Segoe UI',Roboto,Tahoma,Arial,sans-serif;color:#1f2933;direction:{{ $branding['dir'] }};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 0;">
    <tr>
        <td align="center">
            <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;">
                <tr>
                    <td style="background:{{ $branding['primary_color'] }};padding:20px 28px;text-align:{{ $align }};">
                        @if($branding['logo_url'])
                            <img src="{{ $branding['logo_url'] }}" alt="{{ $branding['gym_name'] }}" height="40" style="height:40px;max-width:200px;vertical-align:middle;border:0;">
                        @else
                            <span style="color:#ffffff;font-size:20px;font-weight:700;">{{ $branding['gym_name'] }}</span>
                        @endif
                    </td>
                </tr>
                <tr>
                    <td style="padding:28px;text-align:{{ $align }};">
                        <h1 style="margin:0 0 16px;font-size:20px;line-height:1.4;color:{{ $branding['secondary_color'] }};">{{ $subject }}</h1>
                        <div style="font-size:15px;line-height:1.7;color:#3e4c59;">{!! nl2br(e($body)) !!}</div>
                        @if($actionUrl)
                            <p style="margin:28px 0 8px;">
                                <a href="{{ $actionUrl }}" style="display:inline-block;background:{{ $branding['primary_color'] }};color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600;">{{ $actionText }}</a>
                            </p>
                            <p style="font-size:12px;color:#7b8794;word-break:break-all;">{{ $actionUrl }}</p>
                        @endif
                        @if(!empty($footer))
                            <p style="font-size:13px;color:#7b8794;margin-top:20px;">{{ $footer }}</p>
                        @endif
                    </td>
                </tr>
                <tr>
                    <td style="padding:16px 28px;background:#f9fafb;font-size:12px;color:#7b8794;text-align:{{ $align }};">
                        {{ $branding['gym_name'] }}
                        @if($branding['support_email'])
                            &middot; <a href="mailto:{{ $branding['support_email'] }}" style="color:#7b8794;">{{ $branding['support_email'] }}</a>
                        @endif
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table>
</body>
</html>
