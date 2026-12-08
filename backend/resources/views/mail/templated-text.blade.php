{{-- Plain-text alternative: not HTML, so values are output raw. --}}
{!! $branding['gym_name'] !!}

{!! $subject !!}

{!! $body !!}
@if($actionUrl)

{!! $actionText !!}: {!! $actionUrl !!}
@endif
@if(!empty($footer))

{!! $footer !!}
@endif
@if($branding['support_email'])

{!! $branding['support_email'] !!}
@endif
