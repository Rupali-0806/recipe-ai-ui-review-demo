/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_PDF_SERVICE_URL: string;
  readonly VITE_SHOW_DEMO_LOGINS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  DemoNarrationPlayer: new () => {
    unlock(): void;
    play(url: string, rate?: number, onStart?: () => void): Promise<boolean>;
    stop(): void;
  };
}
