import { supabaseAdmin } from '../../lib/supabase';

export const prerender = false;

const ALLOWED_TRACKS = new Set([
  'Software & Edge-AI Systems Intern',
  'Applied Research & Intellectual Property (IP) Intern',
  'Operations & Systems Analysis Intern'
]);

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function POST({ request }: { request: Request }) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
    }

    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 150);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const college = String(body.college || '').trim().slice(0, 180);
    const degree = String(body.degree || '').trim().slice(0, 150);
    const track = String(body.track || '').trim();
    const portfolioUrl = String(body.portfolioUrl || '').trim().slice(0, 300);
    const note = String(body.note || '').trim().slice(0, 300);
    const consent = Boolean(body.consent);

    if (!fullName || !email.includes('@') || !phone || !college || !degree || !ALLOWED_TRACKS.has(track) || !note || !consent) {
      return jsonResponse({ error: 'Please complete all required fields and confirm the ₹0 fee terms.' }, 400);
    }

    if (!supabaseAdmin) {
      return jsonResponse({ error: 'Application service is not configured.' }, 503);
    }

    const { error } = await supabaseAdmin.from('service_leads').insert({
      form_type: 'Student Internship Application',
      name: fullName,
      email,
      phone,
      organization: college,
      metadata: {
        degree,
        track,
        portfolioUrl: portfolioUrl || null,
        note,
        consent,
        mode: 'Online (Remote)',
        stipend: 'Unpaid (₹0)',
        student_fee: '₹0',
        source: 'kinbosoft-internships'
      },
      status: 'new'
    });

    if (error) throw error;

    return jsonResponse({ success: true, message: 'Application submitted.' }, 200);
  } catch (err) {
    console.error('API Internships POST Error:', err);
    return jsonResponse({ error: 'Failed to submit application. Please try again.' }, 500);
  }
}
