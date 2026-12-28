import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {I18nProvider} from './i18n.ts';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <I18nProvider>
    <App />
  </I18nProvider>
);

// Offline/PWA: só no site publicado (não no desenvolvimento, não em iframe de preview e não dentro do APK).
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.self === window.top && !navigator.userAgent.includes('Electron')) {
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  let isNative = false;
  try {
    isNative = Boolean(cap?.isNativePlatform?.());
  } catch {
    isNative = false;
  }
  if (!isNative) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* sem service worker o jogo funciona normalmente online */
      });
    });
  }
}
