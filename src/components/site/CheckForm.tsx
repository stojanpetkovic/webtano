'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { submitCheck, type CheckState } from '@/app/(site)/[lang]/actions';
import { useLang, useLocalePath, useT } from '@/components/i18n/LangProvider';
import { NAME_KEY } from '@/components/site/ThankYouName';

// Dark fields; on phones 17px text (so iOS never zooms in) and 52px tall.
const input =
  'mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white placeholder:text-white/30 transition hover:border-white/20 focus:border-accent focus:bg-white/[0.06] focus:ring-4 focus:ring-accent/15 focus:outline-none max-md:min-h-[52px] max-md:text-[17px]';
const label = 'text-sm font-medium text-white/80 max-md:text-[15px]';

/** The contact form: a name, a way to reply, and the question. Nothing else. */
export function CheckForm() {
  const lang = useLang();
  const t = useT();
  const lp = useLocalePath();
  const id = (name: string) => `contact-${name}`;
  const [state, action, pending] = useActionState<CheckState, FormData>(submitCheck, { ok: false });
  const utmRef = useRef<HTMLInputElement>(null);
  const referrerRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef('');
  const router = useRouter();

  // leads.js keeps the first campaign and referrer the visitor came with; send them along.
  function attachAttribution(e: React.FormEvent<HTMLFormElement>) {
    nameRef.current = String(new FormData(e.currentTarget).get('name') ?? '').trim().split(/\s+/)[0].slice(0, 40);
    try {
      const saved = JSON.parse(localStorage.getItem('sp_lead_attribution') || 'null');
      if (saved && utmRef.current && referrerRef.current) {
        utmRef.current.value = JSON.stringify(saved.utm || {});
        referrerRef.current.value = saved.referrer || '';
      }
    } catch {
      // Storage blocked: send the form without attribution.
    }
  }

  // A sent form is the conversion Google Ads and the Meta Pixel count (when they are set up and allowed),
  // then the visitor goes on to the thank-you page. The message below shows for the moment that takes.
  useEffect(() => {
    if (!state.ok) return;
    window.wtTrack?.lead();
    try {
      sessionStorage.setItem(NAME_KEY, nameRef.current);
    } catch {
      // Storage blocked: the thank-you page greets without the name.
    }
    router.push(lp('/thank-you'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, router]);

  if (state.ok) {
    return (
      <div className="glass rounded-3xl p-8 text-center sm:p-10" role="status">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 ring-8 ring-accent/5">
          <CheckCircle2 className="h-9 w-9 text-accent" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-2xl text-white">{t('Thank you, your question is in', 'Hvala, pitanje je stiglo')}</h3>
        <p className="mt-3 text-white/60">{t('We reply within one business day.', 'Odgovaramo u roku od jednog radnog dana.')}</p>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={attachAttribution} data-lead-ignore className="glass rounded-3xl p-6 sm:p-9">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={id('name')} className={label}>
            {t('Your name', 'Ime i prezime')}
          </label>
          <input id={id('name')} name="name" required minLength={2} className={input} autoComplete="name" autoCapitalize="words" enterKeyHint="next" />
        </div>
        <div>
          <label htmlFor={id('contact')} className={label}>
            {t('Email or phone', 'Email ili telefon')}
          </label>
          <input id={id('contact')} name="contact" required minLength={6} className={input} placeholder={t('you@company.com or phone', 'ime@firma.rs ili 06x xxx xxxx')} autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor={id('message')} className={label}>
          {t('Your question', 'Vaše pitanje')}
        </label>
        <textarea
          id={id('message')}
          name="message"
          required
          minLength={3}
          rows={5}
          className={`${input} resize-none`}
          placeholder={t('For example: how many leads do my Google Ads bring, and at what cost?', 'Na primer: koliko upita mi donose Google oglasi i po kojoj ceni?')}
        />
      </div>

      {/* Honeypot: hidden from people, filled in by bots. */}
      <div className="hidden" aria-hidden>
        <label>
          Company URL
          <input name="company_url" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input ref={utmRef} type="hidden" name="utm" />
      <input type="hidden" name="lang" value={lang} />
      <input ref={referrerRef} type="hidden" name="referrer" />

      {state.error && (
        <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300 ring-1 ring-red-500/20" role="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="btn-shine group relative mt-6 inline-flex w-full overflow-hidden items-center justify-center gap-2 rounded-full bg-accent px-6 py-4 font-semibold text-ink-950 shadow-glow transition hover:-translate-y-px hover:bg-white disabled:translate-y-0 disabled:opacity-70 max-md:min-h-[54px] max-md:rounded-2xl max-md:text-[17px]"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {pending ? t('Sending…', 'Šaljem…') : t('Send', 'Pošaljite')}
        {!pending && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />}
      </button>
      <p className="mt-4 text-center text-xs text-white/40">
        {t('We use your details only to reply to you. See the', 'Vaše podatke koristimo samo da vam odgovorimo. Pogledajte')}{' '}
        <a href={lp('/privacy')} className="underline underline-offset-2 hover:text-white">
          {t('privacy notice', 'obaveštenje o privatnosti')}
        </a>
        .
      </p>
    </form>
  );
}
