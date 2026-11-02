import { z } from "zod";
import { stripControl } from "@/lib/validation/sanitize";

// Plain text only (React escapes it on output); line breaks in the answer are kept.
export const faqSchema = z.object({
  question: z.string().trim().min(5, "The question is too short (at least 5 characters)").max(200, "The question is too long (max 200 characters)"),
  answer: z.string().trim().min(5, "The answer is too short (at least 5 characters)").max(3000, "The answer is too long (max 3000 characters)"),
  published: z.boolean(),
});

export function faqInputFromFormData(fd: FormData) {
  const get = (k: string) => (typeof fd.get(k) === "string" ? stripControl(fd.get(k) as string) : "");
  return { question: get("question"), answer: get("answer"), published: fd.get("published") === "on" };
}
