interface ImportMetaEnv {
  readonly VITE_DISCORD_CLIENT_ID: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
/** fatto da client/modelli.ts */
declare module 'virtual:modelli' {
  export const files: Record<string, string>;
  export const packs: { url: string; size: number }[];
}
