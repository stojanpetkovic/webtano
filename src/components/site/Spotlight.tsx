'use client';

import { useEffect } from 'react';

/** Feeds the pointer position to every .spot card, so its glow and edge light follow the cursor. One listener for the page. */
export function Spotlight() {
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.<HTMLElement>('.spot');
      if (!card) return;
      const box = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - box.left}px`);
      card.style.setProperty('--y', `${e.clientY - box.top}px`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);
  return null;
}
