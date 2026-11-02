"use server";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth/guard";
import { AppError } from "@/lib/errors";
import { enquiryStatusSchema } from "@/lib/validation/settings";
import { refreshAdmin, run } from "@/server/action-utils";

export async function updateEnquiryStatusAction(id: string, status: string) {
  return run(async () => {
    await assertAdmin();
    const parsed = enquiryStatusSchema.safeParse(status);
    if (!parsed.success) throw new AppError("Invalid status.", 400, "VALIDATION");
    const found = await db.enquiry.updateMany({ where: { id }, data: { status: parsed.data } });
    if (found.count === 0) throw new AppError("That enquiry no longer exists.", 404, "NOT_FOUND");
    refreshAdmin();
    return {};
  });
}
