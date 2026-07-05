"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createCategoryAction,
  deleteCategoryAction,
  renameCategoryAction,
  setCategoryActiveAction,
} from "@/lib/actions/admin";
import { CategoryFlat } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { cn } from "@/lib/utils";

const SELECT_CLASS =
  "border-input h-9 rounded-md border bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

/** Flat list ordered as a tree (parents followed by their children). */
function orderAsTree(categories: CategoryFlat[]): {
  category: CategoryFlat;
  depth: number;
}[] {
  const byParent = new Map<string | null, CategoryFlat[]>();
  for (const category of categories) {
    const bucket = byParent.get(category.parentId) ?? [];
    bucket.push(category);
    byParent.set(category.parentId, bucket);
  }
  const rows: { category: CategoryFlat; depth: number }[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const category of byParent.get(parentId) ?? []) {
      rows.push({ category, depth });
      walk(category.id, depth + 1);
    }
  };
  walk(null, 0);
  return rows;
}

export function CategoryManager({
  categories,
}: {
  categories: CategoryFlat[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newParent, setNewParent] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const rows = orderAsTree(categories);
  const run = (action: () => Promise<string | null>) =>
    startTransition(async () => setError(await action()));

  return (
    <div className="grid gap-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!newName.trim()) return;
          run(async () => {
            const result = await createCategoryAction(
              newName.trim(),
              newParent || null
            );
            if (!result) {
              setNewName("");
              setNewParent("");
            }
            return result;
          });
        }}
      >
        <Input
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="New category name"
          maxLength={80}
          className="h-9 max-w-56"
        />
        <select
          value={newParent}
          onChange={(event) => setNewParent(event.target.value)}
          className={SELECT_CLASS}
          aria-label="Parent category"
        >
          <option value="">Top level</option>
          {rows.map(({ category, depth }) => (
            <option key={category.id} value={category.id}>
              {`${"— ".repeat(depth)}${category.name}`}
            </option>
          ))}
        </select>
        <Button type="submit" size="sm" className="h-9" disabled={isPending}>
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Plus className="size-4" aria-hidden />
          )}
          Add
        </Button>
      </form>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="rounded-xl border bg-card">
        {rows.map(({ category, depth }) => (
          <div
            key={category.id}
            className="flex items-center gap-3 border-b px-4 py-2 last:border-b-0"
            style={{ paddingLeft: `${1 + depth * 1.5}rem` }}
          >
            {renamingId === category.id ? (
              <form
                className="flex flex-1 gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  run(async () => {
                    const result = await renameCategoryAction(
                      category.id,
                      renameValue.trim()
                    );
                    if (!result) setRenamingId(null);
                    return result;
                  });
                }}
              >
                <Input
                  value={renameValue}
                  onChange={(event) => setRenameValue(event.target.value)}
                  maxLength={80}
                  className="h-8 max-w-56"
                  autoFocus
                />
                <Button type="submit" size="sm" disabled={isPending}>
                  Save
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setRenamingId(null)}
                >
                  Cancel
                </Button>
              </form>
            ) : (
              <span
                className={cn(
                  "flex-1 text-sm",
                  depth === 0 && "font-medium",
                  !category.isActive && "text-muted-foreground line-through"
                )}
              >
                {category.name}
              </span>
            )}

            {!category.isActive && renamingId !== category.id && (
              <Badge variant="secondary">Hidden</Badge>
            )}

            {renamingId !== category.id && (
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  disabled={isPending}
                  onClick={() => {
                    setRenamingId(category.id);
                    setRenameValue(category.name);
                  }}
                  aria-label={`Rename ${category.name}`}
                >
                  <Pencil className="size-3.5" aria-hidden />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  disabled={isPending}
                  onClick={() =>
                    run(() =>
                      setCategoryActiveAction(category.id, !category.isActive)
                    )
                  }
                  aria-label={
                    category.isActive
                      ? `Hide ${category.name}`
                      : `Show ${category.name}`
                  }
                >
                  {category.isActive ? (
                    <EyeOff className="size-3.5" aria-hidden />
                  ) : (
                    <Eye className="size-3.5" aria-hidden />
                  )}
                </Button>
                <ConfirmDialog
                  title={`Delete "${category.name}"?`}
                  description="The category must be empty (no listings, no subcategories). This cannot be undone."
                  confirmLabel="Delete category"
                  destructive
                  onConfirm={() =>
                    run(() => deleteCategoryAction(category.id))
                  }
                  trigger={
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 text-destructive hover:text-destructive"
                      disabled={isPending}
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </Button>
                  }
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
