<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>{{ $salon['salon_name'] }}</title></head>
<body style="margin:0;padding:0;background:#F8F1EB;font-family:Helvetica,Arial,sans-serif;color:#30272A;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px;">
  <tr><td align="center">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
      <tr><td style="background:#30272A;padding:28px;text-align:center;">
        <div style="font-family:Georgia,serif;font-size:26px;letter-spacing:4px;color:#D6B779;">{{ strtoupper($salon['salon_name']) }}</div>
      </td></tr>
      <tr><td style="padding:32px;">
        <p style="font-size:16px;margin:0 0 16px;">Hi {{ $a->customer->name }},</p>
        <p style="font-size:16px;line-height:1.6;margin:0 0 24px;">
          @switch($kind)
            @case('confirmed') Great news — your appointment is <strong>confirmed</strong>. We can't wait to see you! @break
            @case('rescheduled') Your appointment has been <strong>moved</strong>. Here are the new details. @break
            @case('cancelled') Unfortunately your appointment has been <strong>cancelled</strong>@if($a->cancellation_reason) ({{ $a->cancellation_reason }})@endif. Please get in touch to rebook. @break
            @default Thank you for booking with us. Your request is <strong>pending</strong> — we'll confirm it shortly.
          @endswitch
        </p>
        <table role="presentation" width="100%" cellpadding="8" cellspacing="0" style="background:#F8F1EB;border-radius:12px;font-size:15px;">
          <tr><td style="color:#8a7b7e;">Reference</td><td><strong>{{ $a->reference }}</strong></td></tr>
          <tr><td style="color:#8a7b7e;">Service</td><td>{{ $a->service->name }}</td></tr>
          <tr><td style="color:#8a7b7e;">Stylist</td><td>{{ $a->stylist->name }}</td></tr>
          <tr><td style="color:#8a7b7e;">Date</td><td>{{ $a->date->format('l, j F Y') }}</td></tr>
          <tr><td style="color:#8a7b7e;">Time</td><td>{{ substr($a->start_time, 0, 5) }} – {{ substr($a->end_time, 0, 5) }}</td></tr>
          <tr><td style="color:#8a7b7e;">Price</td><td>${{ number_format((float) $a->price, 2) }} USD</td></tr>
        </table>
        <p style="text-align:center;margin:28px 0 8px;">
          <a href="{{ $statusUrl }}" style="background:#D9A6A9;color:#30272A;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:bold;">View your booking</a>
        </p>
      </td></tr>
      <tr><td style="padding:20px 32px;border-top:1px solid #f0e6df;font-size:13px;color:#8a7b7e;text-align:center;">
        {{ $salon['address'] }}@if($salon['city']), {{ $salon['city'] }}@endif<br>
        {{ $salon['phone'] }}@if($salon['email']) · {{ $salon['email'] }}@endif
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>
