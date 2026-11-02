// Control characters (NUL, escape codes...) have no place in names, searches or messages, and a NUL byte makes
// PostgreSQL reject the whole query. Newline, carriage return and tab are kept for multi-line messages.
export const stripControl = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
export const hasControl = (s: string) => /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
