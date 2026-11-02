// Runs once when the server starts (not during the build).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startupWarnings } = await import("@/lib/startup-checks");
  const { getEnv } = await import("@/lib/env");
  if (process.env.NODE_ENV === "production") getEnv(); // fail fast, with a clear message, if required settings are missing
  for (const message of startupWarnings(process.env, process.env.NODE_ENV)) {
    console.warn(JSON.stringify({ level: "config", message }));
  }
}
