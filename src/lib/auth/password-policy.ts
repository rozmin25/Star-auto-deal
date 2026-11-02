import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/auth/password";

// Length matters most; we also block the passwords attackers try first and ones built from known details.
const COMMON = [
  "password", "passw0rd", "123456789", "1234567890", "12345678901", "qwertyuiop", "qwerty123", "iloveyou", "letmein", "welcome",
  "admin123", "administrator", "changeme", "abc123456", "111111111", "000000000", "football", "baseball", "monkey123", "dragon123",
];

export function passwordProblem(password: string, ctx: { email?: string; name?: string } = {}): string | null {
  if (password.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters`;
  if (password.length > PASSWORD_MAX) return "Password is too long";
  const flat = password.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (new Set(password).size <= 3) return "Password is too repetitive";
  // Reject a common word with only digits/symbols added or a short tail; long passphrases that merely contain one are fine.
  const letters = flat.replace(/[0-9]/g, "");
  if (COMMON.some((c) => letters === c || (flat.startsWith(c) && flat.length <= c.length + 6))) return "That password is too common or easy to guess";
  if (/starautodeal/.test(flat)) return "Password should not contain the business name";
  const local = (ctx.email ?? "").split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
  if (local.length >= 4 && flat.includes(local)) return "Password should not contain your email address";
  const name = (ctx.name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (name.length >= 4 && flat.includes(name)) return "Password should not contain your name";
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwer|asdf|zxcv){3}/.test(flat)) return "Password is a simple keyboard or number sequence";
  return null;
}
