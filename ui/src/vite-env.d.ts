/// <reference types="vite/client" />

declare const __PAPERCLIP_BUILD_COMMIT__: string | null;

interface ImportMetaEnv {
  /** Public address of the running Orqad app, for a separately hosted landing page. */
  readonly VITE_ORQAD_APP_URL?: string;
}
