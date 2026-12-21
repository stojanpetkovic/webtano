'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { submitCheck, type CheckState } from '@/app/(site)/[lang]/actions';
import { useLang, useLocalePath, useT } from '@/components/i18n/LangProvider';
import { NAME_KEY } from '@/components/site/ThankYouName';
import type { T } from '@/lib/i18n';

const services = (t: T): { value: string; label: string; short?: string }[] => [
  { value: 'new-website', label: t('A new website', 'Novi sajt'), short: t('New site', 'Novi sajt') },
  { value: 'redesign', label: t('A redesign', 'Redizajn'), short: t('Redesign', 'Redizajn') },
  { value: 'seo', label: t('Local SEO', 'Lokalni SEO') },
  { value: 'ads', label: 'Google Ads' },
  { value: 'other', label: t('Something else', 'Nešto drugo') },
];

const timelines = (t: T) => [
  { value: 'asap', label: t('As soon as possible', 'Što pre') },
  { value: '1-3-months', label: t('In 1 to 3 months', 'Za 1 do 3 meseca') },
  { value: 'exploring', label: t('Just exploring', 'Samo se raspitujem') },
];

// Dark fields; on phones 17px text (so iOS never zooms in) and 52px tall.
const input =
  'mt-2 w-full rounded-xl lg:mt-1 lg:py-2 lg:text-[15px] low:py-1.5 border border-white/10 bg-white/[0.04] px-4 py-3 text-white placeholder:text-white/30 transition hover:border-white/20 focus:border-accent focus:bg-white/[0.06] focus:ring-4 focus:ring-accent/15 focus:outline-none max-md:min-h-[52px] max-md:text-[17px] [&>option]:bg-ink-900';
const label = 'text-sm font-medium text-white/80 max-md:text-[15px]';
// Service chips: 44px touch targets on phones.
const chip =
  'inline-block rounded-full border border-white/15 px-4 py-2 text-sm text-white/70 transition hover:border-white/35 hover:text-white peer-checked:border-accent peer-checked:bg-accent peer-checked:text-ink-950 peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 max-md:flex max-md:min-h-11 max-md:items-center max-md:text-[15px]';
// The send button: a full width, 54px app button on phones.
const submit = 'max-md:min-h-[54px] max-md:rounded-2xl max-md:text-[17px] max-md:shadow-none max-md:hover:translate-y-0';

export function CheckForm() {
  const lang = useLang();
  const t = useT();
  const lp = useLocalePath();
  const SERVICES = services(t);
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
      <div
        className="glass rounded-3xl p-8 text-center sm:p-10"
        role="status"
      >
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 ring-8 ring-accent/5">
          <CheckCircle2 className="h-9 w-9 text-accent" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-2xl text-white">{t('Thank you, your request is in', 'Hvala, zahtev je primljen')}</h3>
        <p className="mt-3 text-white/60">
          {t(
            'We will review your website and your local competitors and reply within one business day with concrete next steps.',
            'Pregledaćemo vaš sajt i lokalnu konkurenciju i u roku od jednog radnog dana javiti se sa konkretnim sledećim koracima.',
          )}
        </p>
      </div>
    );
  }

  return (
    <form
      action={action}
      onSubmit={attachAttribution}
      data-lead-ignore
      className="glass rounded-3xl p-6 sm:p-8 lg:px-8 lg:py-[min(3svh,2rem)]"
    >
      <fieldset>
        <legend className={label}>
          {t('What do you need?', 'Šta vam treba?')} <span className="font-normal text-white/40">{t('Pick all that apply.', 'Može i više odgovora.')}</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SERVICES.map((s, i) => (
            <label key={s.value} className="cursor-pointer">
              <input type="checkbox" name="service" value={s.value} defaultChecked={i === 0} className="peer sr-only" />
              <span className={chip}>
                {s.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:mt-[2svh] lg:gap-y-[1.6svh]">
        <div>
          <label htmlFor={id('website')} className={label}>
            {t('Current website', 'Trenutni sajt')}
          </label>
          <input id={id('website')} name="website" placeholder={t('yourbusiness.com', 'vasafirma.rs')} className={input} autoComplete="url" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
        </div>
        <div>
          <label htmlFor={id('business')} className={label}>
            {t('Business and city', 'Delatnost i grad')}
          </label>
          <input id={id('business')} name="business" placeholder={t('Dental clinic in Austin', 'Stomatološka ordinacija, Novi Sad')} className={input} autoCapitalize="sentences" enterKeyHint="next" />
        </div>
        <div>
          <label htmlFor={id('name')} className={label}>
            {t('Your name', 'Ime i prezime')}
          </label>
          <input id={id('name')} name="name" required minLength={2} className={input} autoComplete="name" autoCapitalize="words" enterKeyHint="next" />
        </div>
        <div>
          <label htmlFor={id('email')} className={label}>
            Email
          </label>
          <input id={id('email')} name="email" type="email" required className={input} autoComplete="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
        </div>
        <div>
          <label htmlFor={id('phone')} className={label}>
            {t('Phone', 'Telefon')} <span className="font-normal text-white/40">{t('(optional)', '(nije obavezno)')}</span>
          </label>
          <input id={id('phone')} name="phone" type="tel" className={input} autoComplete="tel" inputMode="tel" enterKeyHint="next" />
        </div>
        <div>
          <label htmlFor={id('timeline')} className={label}>
            {t('When would you like to start?', 'Kada želite da počnete?')}
          </label>
          <select id={id('timeline')} name="timeline" className={input} defaultValue="asap">
            {timelines(t).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 lg:mt-[1.6svh]">
        <label htmlFor={id('message')} className={label}>
          {t('Anything else we should know?', 'Još nešto što bi trebalo da znamo?')} <span className="font-normal text-white/40">{t('(optional)', '(nije obavezno)')}</span>
        </label>
        <textarea id={id('message')} name="message" rows={2} className={`${input} low:h-12`} />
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
        className={`mt-7 inline-flex w-full lg:mt-[2svh] lg:py-3 items-center justify-center gap-2 rounded-full bg-accent px-6 py-4 font-semibold text-ink-950 shadow-glow transition hover:-translate-y-px hover:bg-white disabled:translate-y-0 disabled:opacity-70 ${submit}`}
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {pending ? t('Sending…', 'Šaljem…') : t('Send enquiry', 'Pošaljite upit')}
      </button>
      <p className="mt-4 text-center text-xs lg:mt-[1.4svh] text-white/40">
        {t('We use your details only to reply to you. By sending, you agree to our', 'Vaše podatke koristimo samo da vam odgovorimo. Slanjem prihvatate naše')}{' '}
        <a href={lp('/terms')} className="underline underline-offset-2 hover:text-white">
          {t('terms', 'uslove')}
        </a>{' '}
        {t('and', 'i')}{' '}
        <a href={lp('/privacy')} className="underline underline-offset-2 hover:text-white">
          {t('privacy notice', 'obaveštenje o privatnosti')}
        </a>
        .
      </p>
    </form>
  );
}
