'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react';
import { useLang, useLocalePath, useT } from '@/components/i18n/LangProvider';
import { site } from '@/content/site';
import { localePath, splitPath, type Lang } from '@/lib/i18n';
import { Logo } from './Logo';
import { CookieSettingsLink } from './Tracking';

const NAMES: Record<Lang, string> = { en: 'English', sr: 'Srpski' };

/** EN / SR pill: the current language highlighted, the other one a link to this page in it. */
function LanguageSwitch({ light = false, full = false, onPick }: { light?: boolean; full?: boolean; onPick?: () => void }) {
  const lang = useLang();
  const t = useT();
  const { path } = splitPath(usePathname());
  const other: Lang = lang === 'en' ? 'sr' : 'en';
  return (
    <div
      className={`inline-flex items-center rounded-full p-0.5 font-semibold ${full ? 'text-[13px]' : 'font-mono text-[11px]'} ${light ? 'bg-black/[0.06] text-ink-950' : 'bg-white/[0.06] text-white ring-1 ring-white/10'}`}
    >
      {(['en', 'sr'] as const).map((l) =>
        l === lang ? (
          <span key={l} aria-current="true" className={`rounded-full px-2.5 py-1 ${light ? 'bg-white shadow-sm' : 'bg-white/15'}`}>
            {full ? NAMES[l] : l.toUpperCase()}
          </span>
        ) : (
          // A plain link: the other language has its own root layout (html lang, fonts, scripts),
          // so it loads as a fresh page instead of a client-side transition.
          <a
            key={l}
            href={localePath(other, path)}
            hrefLang={l === 'sr' ? 'sr-Latn-RS' : 'en-US'}
            lang={l === 'sr' ? 'sr-Latn' : 'en'}
            onClick={onPick}
            aria-label={t('Ova stranica na srpskom', 'This page in English')}
            className={`rounded-full px-2.5 py-1 transition ${light ? 'text-zinc-500 hover:text-ink-950' : 'text-white/55 hover:text-white'}`}
          >
            {full ? NAMES[l] : l.toUpperCase()}
          </a>
        ),
      )}
    </div>
  );
}

export function Header() {
  const lang = useLang();
  const t = useT();
  const lp = useLocalePath();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = splitPath(usePathname()).path;
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the menu after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // While the menu is open: no page scroll behind it, Escape closes it, focus starts inside it.
  useEffect(() => {
    if (!open) return;
    const menuButton = menuButtonRef.current;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      menuButton?.focus();
    };
  }, [open]);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b px-5 transition-all sm:px-8 duration-300 ${
          scrolled ? 'border-white/10 bg-ink-975/75 backdrop-blur-xl backdrop-saturate-150' : 'border-transparent bg-ink-975'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4">
          <Link href={lp('/')} aria-label={t('WebTano home', 'WebTano početna')} className="shrink-0 transition-opacity hover:opacity-90">
            <Logo light className="h-8 w-auto sm:h-9" />
          </Link>

          <nav aria-label={t('Main', 'Glavni meni')} className="absolute left-1/2 hidden -translate-x-1/2 md:block">
            <ul className="flex items-center gap-1">
              {site.nav.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={lp(item.href)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative block px-4 py-2 text-sm font-medium transition duration-200 ${active ? 'text-white' : 'text-white/60 hover:text-white'}`}
                    >
                      {item.label[lang]}
                      <span
                        className={`absolute inset-x-4 -bottom-0.5 h-px bg-accent transition-transform duration-300 ${active ? 'scale-x-100' : 'scale-x-0'}`}
                        aria-hidden
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <LanguageSwitch />
            </div>
            <Link
              href={lp('/contact')}
              className="group hidden items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold whitespace-nowrap text-ink-950 transition hover:bg-accent sm:inline-flex md:max-lg:hidden"
            >
              {t('Start a project', 'Započnimo projekat')}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={t('Open menu', 'Otvori meni')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/10 transition active:bg-white/10 md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {/* Phone menu: a full screen dark panel with large links. */}
      <div
        id="mobile-nav"
        inert={!open}
        className={`fixed inset-0 z-[60] flex flex-col bg-ink-975/95 backdrop-blur-2xl transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Logo light className="h-8 w-auto" />
          <button
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t('Close menu', 'Zatvori meni')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/10"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <nav aria-label={t('Mobile', 'Meni za telefon')} className="flex flex-1 flex-col justify-center px-6">
          <ul>
            {site.nav.map((item, i) => (
              <li
                key={item.href}
                className={`border-b border-white/10 transition duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}
                style={{ transitionDelay: open ? `${100 + i * 70}ms` : '0ms' }}
              >
                <Link
                  href={lp(item.href)}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className="flex items-center justify-between py-5 font-display text-4xl text-white aria-[current=page]:text-accent"
                >
                  {item.label[lang]}
                  <ArrowUpRight className="h-6 w-6 text-white/30" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/45">
            <Link href={lp('/privacy')} onClick={() => setOpen(false)}>
              {t('Privacy', 'Privatnost')}
            </Link>
            <Link href={lp('/terms')} onClick={() => setOpen(false)}>
              {t('Terms', 'Uslovi')}
            </Link>
            <Link href={lp('/blog')} onClick={() => setOpen(false)}>
              Blog
            </Link>
            {/* The cookie choices open over the page, so the menu closes first. */}
            <span onClickCapture={() => setOpen(false)}>
              <CookieSettingsLink />
            </span>
          </p>
        </nav>
        <div className={`flex items-center justify-between gap-4 px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] transition duration-700 ${open ? 'opacity-100' : 'opacity-0'}`}>
          <LanguageSwitch full onPick={() => setOpen(false)} />
          <Link href={lp('/contact')} onClick={() => setOpen(false)} className="rounded-full bg-accent px-5 py-3 text-sm font-semibold whitespace-nowrap text-ink-950 max-[380px]:px-4">
            {t('Start a project', 'Započnimo projekat')}
          </Link>
        </div>
      </div>
    </>
  );
}
