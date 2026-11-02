import type { Metadata } from "next";
import { FaqRow, NewFaqForm } from "@/components/admin/FaqManager";
import { requireAdminPage } from "@/lib/auth/guard";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "FAQs" };

export default async function AdminFaqs() {
  await requireAdminPage();
  const faqs = await db.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">FAQs</h1>
        <p className="mt-1 text-sm text-fg-subtle">Questions customers often ask. They appear on the FAQs page, and the first five on the home page. Changes show on the website straight away.</p>
      </div>
      <NewFaqForm />
      {faqs.length === 0 ? (
        <p className="rounded-lg border border-line bg-card p-8 text-center text-fg-subtle">No questions yet. Ideas: finance, documents and transfer of ownership, test drives, warranty, trade-ins. Only add what is true for your dealership.</p>
      ) : (
        <ul className="space-y-4">{faqs.map((f, i) => <FaqRow key={f.id} faq={{ id: f.id, question: f.question, answer: f.answer, published: f.published }} index={i} total={faqs.length} />)}</ul>
      )}
    </div>
  );
}
