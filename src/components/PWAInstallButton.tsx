import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const AndroidGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M17.523 15.341a1.001 1.001 0 1 1 0-2.002 1.001 1.001 0 0 1 0 2.002Zm-11.046 0a1.001 1.001 0 1 1 0-2.002 1.001 1.001 0 0 1 0 2.002Zm11.405-6.02 1.997-3.46a.416.416 0 0 0-.152-.567.416.416 0 0 0-.568.152l-2.022 3.503C15.616 8.25 13.86 7.86 12 7.86s-3.616.39-5.137 1.089L4.841 5.446a.416.416 0 0 0-.568-.152.416.416 0 0 0-.152.567l1.997 3.46C2.688 11.186.343 14.658 0 18.761h24c-.344-4.103-2.688-7.575-6.118-9.44Z" />
  </svg>
);

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGuide]);

  // Pokud aplikace už běží jako nainstalovaná PWA (standalone), ikonu skryjeme.
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonLabel = isIOS ? 'Instalovat' : 'Android';
  const ariaLabel = isInstallable
    ? 'Nainstalovat aplikaci PFTP na Android'
    : isIOS
      ? 'Návod k instalaci aplikace PFTP na iPhone / iPad'
      : 'Instalovat aplikaci PFTP na Android';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={ariaLabel}
        aria-label={ariaLabel}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-teal-border)] bg-[var(--ot-accent-teal-soft)] text-[var(--ot-accent-teal-dark)] hover:border-[var(--ot-accent-teal)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <AndroidGlyph className="w-3.5 h-3.5 shrink-0" />
        )}
        <Download className="w-3 h-3 shrink-0 opacity-80" />
        <span>{buttonLabel}</span>
      </button>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-md ot-card p-5 shadow-xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[var(--ot-radius-control)] bg-[var(--ot-accent-teal-soft)] border border-[var(--ot-accent-teal-border)] text-[var(--ot-accent-teal-dark)] flex items-center justify-center shrink-0">
                    {isIOS ? (
                      <Smartphone className="w-4 h-4" />
                    ) : (
                      <AndroidGlyph className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h2
                      id="pwa-install-title"
                      className="font-display text-sm font-bold text-[var(--ot-text-primary)]"
                    >
                      {isIOS ? 'Instalace PFTP na iPhone / iPad' : 'Instalace PFTP na Android'}
                    </h2>
                    <p className="text-xs text-[var(--ot-text-muted)]">
                      Plnohodnotná aplikace s ikonou na ploše a offline provozem
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Zavřít návod"
                  className="p-1 rounded-[var(--ot-radius-control)] text-[var(--ot-text-muted)] hover:text-[var(--ot-text-primary)] hover:bg-[var(--ot-surface-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2 text-xs text-[var(--ot-text-secondary)] list-decimal list-inside">
                  <li>
                    Otevřete aplikaci v prohlížeči{' '}
                    <strong className="text-[var(--ot-text-primary)]">Safari</strong>.
                  </li>
                  <li>
                    Klepněte na ikonu{' '}
                    <strong className="text-[var(--ot-text-primary)]">Sdílet</strong> ve spodní
                    liště.
                  </li>
                  <li>
                    Vyberte{' '}
                    <strong className="text-[var(--ot-text-primary)]">Přidat na plochu</strong> a
                    potvrďte <strong className="text-[var(--ot-text-primary)]">Přidat</strong>.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2 text-xs text-[var(--ot-text-secondary)] list-decimal list-inside">
                  <li>
                    {isAndroid
                      ? 'Pokud vidíte vlevo nahoře křížek (✕), klepněte nejdříve na '
                      : 'Otevřete publikovanou adresu aplikace v prohlížeči Google Chrome na Androidu (pokud se otevře v náhledu s křížkem ✕, zvolte '}
                    <strong className="text-[var(--ot-text-primary)]">⋮ → Otevřít v Chrome</strong>
                    {isAndroid ? '.' : ').'}
                  </li>
                  <li>
                    V Google Chrome klepněte na toto tlačítko{' '}
                    <strong className="text-[var(--ot-text-primary)]">Android</strong> nebo v menu{' '}
                    <strong className="text-[var(--ot-text-primary)]">⋮</strong> vyberte{' '}
                    <strong className="text-[var(--ot-text-primary)]">
                      Nainstalovat aplikaci / Přidat na plochu
                    </strong>
                    .
                  </li>
                  <li>
                    Potvrďte{' '}
                    <strong className="text-[var(--ot-text-primary)]">Instalovat</strong> — PFTP se
                    otevře přes celou obrazovku bez lišty prohlížeče.
                  </li>
                </ol>
              )}

              <div className="ot-card-subtle p-3 text-xs text-[var(--ot-text-secondary)]">
                <strong className="text-[var(--ot-text-primary)]">Offline režim:</strong> Celý
                deterministický klinický engine, rozhodovací strom, katalog 16 výkonů, knihovna
                studií i tisk/PDF fungují po instalaci bez připojení k internetu.
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[var(--ot-accent-blue-btn)] hover:bg-[var(--ot-accent-blue-hover)] rounded-[var(--ot-radius-control)] cursor-pointer"
                >
                  Rozumím
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-[var(--ot-radius-control)] border border-amber-500/40 bg-amber-500/95 px-3 py-1.5 text-xs font-medium text-slate-950 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline režim — klinický engine pracuje lokálně</span>
    </div>
  );
};
