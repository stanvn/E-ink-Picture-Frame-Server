declare module 'imagemagick' {
  interface ConvertCallback {
    (error: Error | null, stdout?: string): void;
  }

  export function convert(args: string[], callback: ConvertCallback): void;
}
