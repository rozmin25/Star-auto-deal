import type { Metadata } from "next";
import { CarForm, EMPTY_CAR } from "@/components/admin/CarForm";
import { requireAdminPage } from "@/lib/auth/guard";
import { imageStorageStatus } from "@/lib/images/storage";

export const metadata: Metadata = { title: "Add car" };

export default async function NewCar() {
  await requireAdminPage();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Add car</h1>
      {imageStorageStatus() === "missing" && (
        <p role="alert" className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Photo storage is not configured yet, so photo uploads will fail. You can still save the car and add photos later.
        </p>
      )}
      <CarForm mode="create" initial={EMPTY_CAR} />
    </div>
  );
}
