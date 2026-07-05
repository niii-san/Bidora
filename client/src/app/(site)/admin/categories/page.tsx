import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { CategoryFlat } from "@/lib/types";
import { CategoryManager } from "@/components/admin/category-manager";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/admin");

  const res = await apiFetch<{ categories: CategoryFlat[] }>(
    "/admin/categories"
  );
  const categories = res.ok ? (res.data?.categories ?? []) : [];

  return (
    <div className="grid max-w-3xl gap-4">
      <p className="text-sm text-muted-foreground">
        The nested taxonomy buyers browse. Hidden categories disappear from
        the public tree (and their subcategories with them); deleting
        requires the category to be empty.
      </p>
      <CategoryManager categories={categories} />
    </div>
  );
}
