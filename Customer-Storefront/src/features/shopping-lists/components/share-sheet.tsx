'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Copy, Ellipsis, Mail, MessageCircle, MessageSquare, Printer, Send } from 'lucide-react';
import Image from 'next/image';
import { DialogShell } from '@/components/ui/dialog-shell';
import { CloseButton } from '@/components/ui/drawer';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';

interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  url: string;
  onPrint: () => void;
}

const brand = (path: string) => (
  <svg viewBox="0 0 24 24" className="size-[26px] fill-white" aria-hidden>
    <path d={path} />
  </svg>
);

const FACEBOOK = 'M13.5 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.6-1.5h1.7V3.4c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2v2.3H7.5V13h2.7v8z';
const X_LOGO =
  'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z';
const LINKEDIN =
  'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z';

/** Share a list: messaging apps, copy the link, print, or the device's share sheet (Angular: the wishlist share sheet). */
export function ShareSheet({ open, onClose, title, url, onPrint }: ShareSheetProps) {
  const t = useT();
  const row = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState({ left: false, right: false });
  const canNativeShare = useHydrated() && typeof navigator.share === 'function';

  const text = `${t('Check out my shopping list')} "${title}"`;
  const u = encodeURIComponent(url);
  const tx = encodeURIComponent(text);
  // iOS / macOS Messages expects "&body=", others "?body=".
  const smsSep = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) ? '&' : '?';
  const apps: { name: string; bg: string; icon: ReactNode; href: string; external?: boolean }[] = [
    {
      name: t('Messages'),
      bg: 'linear-gradient(#5ff777, #0abd2c)',
      icon: <MessageSquare className="size-6 fill-white text-white" />,
      href: `sms:${smsSep}body=${tx}%20${u}`,
    },
    {
      name: t('Mail'),
      bg: 'linear-gradient(#55b5fb, #1572f0)',
      icon: <Mail className="size-6 text-white" />,
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${tx}%0A${u}`,
    },
    { name: 'WhatsApp', bg: '#25d366', icon: <MessageCircle className="size-6 text-white" />, external: true, href: `https://wa.me/?text=${tx}%20${u}` },
    { name: 'Telegram', bg: '#29a9eb', icon: <Send className="size-6 text-white" />, external: true, href: `https://t.me/share/url?url=${u}&text=${tx}` },
    { name: 'Facebook', bg: '#1877f2', icon: brand(FACEBOOK), external: true, href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: 'X', bg: '#000', icon: brand(X_LOGO), external: true, href: `https://twitter.com/intent/tweet?url=${u}&text=${tx}` },
    { name: 'LinkedIn', bg: '#0a66c2', icon: brand(LINKEDIN), external: true, href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  ];

  const updateArrows = () => {
    const el = row.current;
    if (el) setArrows({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
  };

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(updateArrows);
    window.addEventListener('resize', updateArrows);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener('resize', updateArrows);
    };
  }, [open]);

  const copy = async () => {
    const done = () => {
      onClose();
      void notify.toast(t('Link copied to clipboard'));
    };
    // The Clipboard API needs https (or localhost); Angular fell back to a hidden textarea otherwise.
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error('no clipboard');
      await navigator.clipboard.writeText(url);
      return done();
    } catch {
      const input = document.createElement('textarea');
      input.value = url;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      input.setSelectionRange(0, 99999);
      const ok = document.execCommand('copy');
      input.remove();
      if (ok) done();
      else void notify.toast(t('Could not copy the link'), 'error');
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, text, url });
      onClose();
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') void notify.toast(t('Sharing is not available on this device'), 'error');
    }
  };

  const action = (label: string, icon: ReactNode, onClick: () => void) => (
    <button type="button" onClick={onClick} className="flex w-[76px] shrink-0 cursor-pointer flex-col items-center gap-1.5 text-ink">
      <span className="grid size-14 place-items-center rounded-[14px] bg-white text-[#333] shadow-sm transition-transform hover:scale-105">{icon}</span>
      <span className="text-xs">{label}</span>
    </button>
  );

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      label={t('Share list with others')}
      className="inset-0 m-auto h-fit max-h-[90dvh] w-[460px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-2xl bg-[#f2f2f7] pt-2.5 pb-4 shadow-2xl backdrop:bg-black/40"
    >
      <div className="mx-4 mt-1 mb-3 flex items-center gap-3 border-b border-[#d8d8dd] pb-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-white">
          <Image src="/images/shopping-list/share.svg" alt="" width={22} height={22} className="size-[22px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-[#111]">{title || t('Shopping list')}</p>
          <p className="truncate text-xs text-[#8e8e93]">{url}</p>
        </div>
        <CloseButton onClick={onClose} className="size-[30px] bg-[#e3e3e8] text-[#6e6e73] hover:bg-[#d8d8dd] [&_svg]:size-4" />
      </div>

      <div className="relative mb-1 border-b border-[#d8d8dd]">
        {arrows.left && <ScrollArrow side="left" onClick={() => row.current?.scrollBy({ left: -row.current.clientWidth * 0.8, behavior: 'smooth' })} />}
        <div ref={row} onScroll={updateArrows} className="mx-4 flex snap-x gap-1.5 overflow-x-auto pt-2.5 pb-3 [scrollbar-width:thin]">
          {apps.map((app) => (
            <a
              key={app.name}
              href={app.href}
              target={app.external ? '_blank' : undefined}
              rel="noopener noreferrer"
              onClick={onClose}
              className="flex w-[76px] shrink-0 snap-start flex-col items-center gap-1.5 text-ink hover:no-underline"
            >
              <span className="grid size-14 place-items-center rounded-[14px] transition-transform hover:scale-105" style={{ background: app.bg }}>
                {app.icon}
              </span>
              <span className="text-xs">{app.name}</span>
            </a>
          ))}
        </div>
        {arrows.right && <ScrollArrow side="right" onClick={() => row.current?.scrollBy({ left: row.current.clientWidth * 0.8, behavior: 'smooth' })} />}
      </div>

      <div className="mx-4 flex gap-1.5 pt-2.5">
        {action(t('Copy'), <Copy className="size-6" aria-hidden />, copy)}
        {action(t('Print'), <Printer className="size-6" aria-hidden />, () => {
          onClose();
          onPrint();
        })}
        {canNativeShare && action(t('More'), <Ellipsis className="size-6" aria-hidden />, nativeShare)}
      </div>
    </DialogShell>
  );
}

function ScrollArrow({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const t = useT();
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? t('Scroll left') : t('Scroll right')}
      className={`absolute top-7 z-[2] grid size-8 cursor-pointer place-items-center rounded-full bg-white text-[#333] shadow-[0_2px_8px_rgba(0,0,0,0.2)] hover:bg-[#f5f5f5] ${side === 'left' ? 'left-1' : 'right-1'}`}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}
