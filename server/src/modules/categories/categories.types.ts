import { pgSchema } from "../../db";

export type CategoryRow = typeof pgSchema.categoriesTable.$inferSelect;

export interface CreateCategoryDto {
    name: string;
    parentId?: string | null;
    sortOrder?: number;
}

export interface UpdateCategoryDto {
    name?: string;
    parentId?: string | null;
    sortOrder?: number;
    isActive?: boolean;
}

export interface CategoryTreeNode {
    id: string;
    name: string;
    slug: string;
    sortOrder: number;
    children: CategoryTreeNode[];
}
