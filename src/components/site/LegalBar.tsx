import Link from 'next/link';
import { site } from '@/content/site';
import { DEFAULT_LANG, localePath, translator, type Lang } from '@/lib/i18n';
import { CookieSettingsLink } from './Tracking';

/**
 * The thin line along the bottom of every page, in place of a footer: the company
 * name and the legal links. On phones the tab bar takes that spot and the same
 * links are in the menu.
 */
export function LegalBar({ lang = DEFAULT_LANG, legalName }: { lang?: Lang; legalName?: string }) {
  const t = translator(lang);
  const link = 'transition hover:text-white';
  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 h-9 border-t border-white/10 bg-ink-975/85 px-5 text-[11px] text-white/45 backdrop-blur-xl sm:px-8 max-md:hidden">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4">
        <p className="truncate">
          © {new Date().getFullYear()} {legalName?.trim() || site.legalName}
        </p>
        <p className="flex shrink-0 items-center gap-4">
          <Link href={localePath(lang, '/blog')} className={link}>
            Blog
          </Link>
          <Link href={localePath(lang, '/privacy')} className={link}>
            {t('Privacy', 'Privatnost')}
          </Link>
          <Link href={localePath(lang, '/terms')} className={link}>
            {t('Terms', 'Uslovi')}
          </Link>
          <CookieSettingsLink className={link} />
        </p>
      </div>
    </footer>
  );
}
