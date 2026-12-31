// Optional Supabase Edge Function template for inquiry email notifications.
// Deploy via Supabase CLI (`supabase functions deploy notify-inquiry`) and wire
// a Database Webhook on `public.contact_requests` (INSERT / UPDATE).
//
// Required Edge Function secrets (never commit values to Git):
//   RESEND_API_KEY
//   NOTIFY_FROM_EMAIL (e.g. "PalamNest <notifications@yourdomain.in>")
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface ContactRequestWebhookPayload {
  type: 'INSERT' | 'UPDATE';
  table: string;
  record: {
    id: string;
    listing_id: string;
    renter_id: string;
    owner_id: string;
    renter_name: string;
    move_in_window: string;
    household_type: string;
    status: string;
    owner_reply?: string;
  };
  old_record?: {
    status?: string;
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendEmail(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Email provider error (${response.status}): ${body}`);
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
    });
  }

  const webhookSecret = Deno.env.get('NOTIFY_WEBHOOK_SECRET');
  if (webhookSecret) {
    const provided = req.headers.get('x-webhook-secret');
    if (provided !== webhookSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
      });
    }
  }

  const resendKey = Deno.env.get('RESEND_API_KEY');
  const fromEmail = Deno.env.get('NOTIFY_FROM_EMAIL');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!resendKey || !fromEmail || !supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({
        skipped: true,
        reason: 'Missing notification environment secrets.',
      }),
      { status: 200 },
    );
  }

  const payload = (await req.json()) as ContactRequestWebhookPayload;
  if (payload.table !== 'contact_requests' || !payload.record) {
    return new Response(JSON.stringify({ skipped: true }), { status: 200 });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { record, old_record: oldRecord, type } = payload;

  const { data: property } = await adminClient
    .from('properties')
    .select('title, locality')
    .eq('id', record.listing_id)
    .maybeSingle();

  const listingLabel = property
    ? `${property.title} (${property.locality})`
    : 'your PalamNest property';

  if (type === 'INSERT') {
    const { data: ownerAuth } = await adminClient.auth.admin.getUserById(
      record.owner_id,
    );
    const ownerEmail = ownerAuth?.user?.email;
    if (!ownerEmail) {
      return new Response(JSON.stringify({ skipped: true }), { status: 200 });
    }

    await sendEmail({
      apiKey: resendKey,
      from: fromEmail,
      to: ownerEmail,
      subject: `New rental inquiry on ${listingLabel}`,
      html: `<p>You received a new inquiry from <strong>${escapeHtml(record.renter_name)}</strong> (${escapeHtml(record.household_type)}, move-in: ${escapeHtml(record.move_in_window)}).</p><p>Sign in to PalamNest and open <strong>Inquiries</strong> to reply securely.</p>`,
    });
  } else if (
    type === 'UPDATE' &&
    record.status === 'responded' &&
    oldRecord?.status !== 'responded'
  ) {
    const { data: renterAuth } = await adminClient.auth.admin.getUserById(
      record.renter_id,
    );
    const renterEmail = renterAuth?.user?.email;
    if (!renterEmail) {
      return new Response(JSON.stringify({ skipped: true }), { status: 200 });
    }

    await sendEmail({
      apiKey: resendKey,
      from: fromEmail,
      to: renterEmail,
      subject: `Owner replied to your inquiry for ${listingLabel}`,
      html: `<p>The property owner responded to your contact request for <strong>${escapeHtml(listingLabel)}</strong>.</p><p>Sign in to PalamNest and open <strong>Inquiries</strong> to view their reply and any shared contact number.</p>`,
    });
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 });
});
