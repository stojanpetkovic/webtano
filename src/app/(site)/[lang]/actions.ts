'use server';

import { headers } from 'next/headers';
import { findSite, isRateLimited, recordLead, visitorHash } from '@/lib/admin/ingest';
import { site } from '@/content/site';
import { env } from '@/lib/admin/env';
import { hashIp } from '@/lib/admin/leads';
import { subscribe, tooManySignups } from '@/lib/admin/newsletter';
import { isLang, translator } from '@/lib/i18n';

/** The forms send the page's language, so errors come back in it. */
const textFor = (formData: FormData) => {
  const lang = formData.get('lang');
  return translator(isLang(lang) ? lang : 'en');
};

export interface CheckState {
  ok: boolean;
  error?: string;
}

const FIELDS = ['name', 'message'] as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s()./-]+$/;

/**
 * The contact form: name, a way to reply and the question. It goes straight into the lead admin as a lead
 * of the webtano.com site, so it arrives like any client site's enquiry: one
 * record in /admin and one notification email.
 */
export async function submitCheck(_prev: CheckState, formData: FormData): Promise<CheckState> {
  const t = textFor(formData);
  const fields: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key)?.toString().trim().slice(0, key === 'message' ? 5000 : 200) ?? '';
    if (value) fields[key] = value;
  }

  // One field takes either an email or a phone number; it is stored as the one it is, so the admin can reply.
  const contact = formData.get('contact')?.toString().trim().slice(0, 200) ?? '';
  if (EMAIL.test(contact)) fields.email = contact;
  else if (PHONE.test(contact) && contact.replace(/\D/g, '').length >= 6) fields.phone = contact;

  if (!fields.name || fields.name.length < 2 || !(fields.email || fields.phone)) {
    return {
      ok: false,
      error: t('Please fill in your name and an email or phone number we can reply to.', 'Upišite ime i email ili telefon na koji možemo da vam odgovorimo.'),
    };
  }
  if (!fields.message || fields.message.length < 3) {
    return { ok: false, error: t('Please write your question.', 'Upišite vaše pitanje.') };
  }

  // Bots fill the hidden field; tell them it worked and keep the lead out of the inbox.
  const spam = Boolean(formData.get('company_url')?.toString());

  try {
    const target = await findSite(site.leadsSiteKey);
    if (!target) throw new Error('webtano.com site missing in the lead admin');

    const h = await headers();
    const request = new Request(site.url, { headers: h });
    const ipHash = visitorHash(request, h.get('x-real-ip') ?? undefined, target);
    if (await isRateLimited(target, ipHash)) {
      return { ok: false, error: t('Too many requests. Please try again in a few minutes.', 'Previše zahteva. Pokušajte ponovo za nekoliko minuta.') };
    }

    // The campaign the visitor first arrived with, as leads.js remembered it.
    const pageUrl = h.get('referer');
    let utm: unknown = {};
    try {
      utm = JSON.parse(formData.get('utm')?.toString() || '{}');
    } catch {
      // Malformed: store the lead without campaign data.
    }

    const lead = await recordLead({
      site: target,
      fields,
      spam,
      form: 'website-check',
      pageUrl,
      referrer: formData.get('referrer')?.toString() || null,
      utm,
      userAgent: h.get('user-agent'),
      ipHash,
    });
    if (!lead) throw new Error('lead insert failed');
    return { ok: true };
  } catch (error) {
    console.error('Contact form failed:', error);
    return { ok: false, error: t('Something went wrong. Please try again in a minute.', 'Nešto nije u redu. Pokušajte ponovo za minut.') };
  }
}

export interface NewsletterState {
  ok: boolean;
  error?: string;
}

const SOURCES = ['popup', 'footer'];

/** Newsletter sign-up from the popup or the footer: stores it as pending and sends the confirmation email. */
export async function subscribeNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const t = textFor(formData);
  const email = formData.get('email')?.toString().trim().slice(0, 200) ?? '';
  if (!EMAIL.test(email)) return { ok: false, error: t('Please enter a valid email.', 'Upišite ispravan email.') };
  // Bots fill the hidden field; tell them it worked and store nothing.
  if (formData.get('company_url')?.toString()) return { ok: true };
  const source = SOURCES.includes(String(formData.get('source'))) ? String(formData.get('source')) : 'footer';

  try {
    const h = await headers();
    const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
    const ipHash = hashIp(ip, env.ipHashSalt || 'newsletter');
    if (await tooManySignups(ipHash)) {
      return { ok: false, error: t('Too many requests. Please try again in a few minutes.', 'Previše zahteva. Pokušajte ponovo za nekoliko minuta.') };
    }
    await subscribe({ email, source, pageUrl: h.get('referer'), ipHash, userAgent: h.get('user-agent') });
    return { ok: true };
  } catch (error) {
    console.error('Newsletter sign-up failed:', error);
    return { ok: false, error: t('Something went wrong. Please try again in a minute.', 'Nešto nije u redu. Pokušajte ponovo za minut.') };
  }
}
