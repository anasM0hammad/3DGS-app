// TypeScript declarations for HTML5 capture attribute
// This enables native camera capture on mobile devices

declare global {
  interface HTMLInputElement {
    capture?: string | boolean;
  }
}

export {};

