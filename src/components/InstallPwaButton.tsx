import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { LanguageCode } from '../game/i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const INSTALL_LABELS: Partial<Record<LanguageCode, string>> = {
  de: 'Installieren',
  en: 'Install',
  ar: 'تثبيت',
  es: 'Instalar',
  fr: 'Installer',
  it: 'Installa',
  pt: 'Instalar',
  tr: 'Yükle',
  ru: 'Установить',
};

export function InstallPwaButton({ language }: { language: LanguageCode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      setInstalled(true);
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || !deferredPrompt) return null;

  const handleInstall = async () => {
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
      }
    } finally {
      setDeferredPrompt(null);
    }
  };

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-2.5 py-1.5 font-mono text-[11px] font-bold text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-500/30 cursor-pointer"
    >
      <Download className="h-3.5 w-3.5 text-cyan-300" />
      <span>{INSTALL_LABELS[language] ?? 'Install'}</span>
    </button>
  );
}
