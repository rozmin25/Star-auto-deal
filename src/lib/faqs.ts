import { db } from "@/lib/db";

export type PublicFaq = { id: string; question: string; answer: string };

// Published questions in the order the owner arranged them. The page never breaks if the lookup fails.
export async function getPublishedFaqs(limit?: number): Promise<PublicFaq[]> {
  try {
    return await db.faq.findMany({
      where: { published: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], ...(limit ? { take: limit } : {}),
      select: { id: true, question: true, answer: true },
    });
  } catch (err) {
    console.error("[faqs]", err);
    return [];
  }
}
