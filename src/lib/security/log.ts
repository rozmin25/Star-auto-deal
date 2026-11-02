// Structured security events for the server log (picked up by the hosting provider's log viewer).
// Never pass passwords, tokens, raw IPs or full emails: callers pass already-hashed identifiers.
export function securityLog(event: string, details: Record<string, string | number | boolean> = {}) {
  console.warn(JSON.stringify({ level: "security", event, at: new Date().toISOString(), ...details }));
}
