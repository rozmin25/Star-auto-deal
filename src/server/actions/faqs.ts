"use server";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth/guard";
import { AppError, ValidationError } from "@/lib/errors";
import { fieldErrors } from "@/lib/validation/car";
import { faqInputFromFormData, faqSchema } from "@/lib/validation/faq";
import { refreshAdmin, run } from "@/server/action-utils";

const MAX_FAQS = 100;
const parse = (fd: FormData) => {
  const r = faqSchema.safeParse(faqInputFromFormData(fd));
  if (!r.success) throw new ValidationError(fieldErrors(r.error));
  return r.data;
};

async function orderedIds() {
  return (await db.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } })).map((f) => f.id);
}
const renumber = (ids: string[]) => db.$transaction(ids.map((id, i) => db.faq.update({ where: { id }, data: { sortOrder: i } })));

export async function createFaqAction(formData: FormData) {
  return run(async () => {
    await assertAdmin();
    const data = parse(formData);
    if ((await db.faq.count()) >= MAX_FAQS) throw new AppError(`You can have at most ${MAX_FAQS} questions.`, 400, "LIMIT");
    const last = await db.faq.aggregate({ _max: { sortOrder: true } });
    await db.faq.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
    refreshAdmin();
    return {};
  });
}

export async function updateFaqAction(id: string, formData: FormData) {
  return run(async () => {
    await assertAdmin();
    const data = parse(formData);
    const res = await db.faq.updateMany({ where: { id }, data });
    if (res.count === 0) throw new AppError("That question no longer exists.", 404, "NOT_FOUND");
    refreshAdmin();
    return {};
  });
}

export async function deleteFaqAction(id: string) {
  return run(async () => {
    await assertAdmin();
    const res = await db.faq.deleteMany({ where: { id } });
    if (res.count === 0) throw new AppError("That question no longer exists.", 404, "NOT_FOUND");
    await renumber(await orderedIds());
    refreshAdmin();
    return {};
  });
}

export async function moveFaqAction(id: string, direction: "up" | "down") {
  return run(async () => {
    await assertAdmin();
    if (direction !== "up" && direction !== "down") throw new AppError("Invalid move.", 400, "VALIDATION");
    const ids = await orderedIds();
    const from = ids.indexOf(id);
    if (from < 0) throw new AppError("That question no longer exists.", 404, "NOT_FOUND");
    const to = direction === "up" ? from - 1 : from + 1;
    if (to < 0 || to >= ids.length) return {};
    [ids[from], ids[to]] = [ids[to], ids[from]];
    await renumber(ids);
    refreshAdmin();
    return {};
  });
}
