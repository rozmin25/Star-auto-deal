"use client";
import { FormMessage, SubmitButton, TextField, useServerForm } from "@/components/admin/ui";
import { loginAction } from "@/server/actions/auth";

export function LoginForm() {
  const { state, pending, onSubmit } = useServerForm(loginAction);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <FormMessage state={state} />
      <TextField label="Email" name="email" type="email" autoComplete="username" required />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      <SubmitButton pending={pending} pendingText="Signing in..." className="w-full">Sign in</SubmitButton>
    </form>
  );
}
