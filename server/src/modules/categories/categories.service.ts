import { v4 } from "uuid";
import { CategoriesRepository } from "./categories.repository";
import {
    CategoryRow,
    CategoryTreeNode,
    CreateCategoryDto,
    UpdateCategoryDto
} from "./categories.types";
import { HttpError, slugify } from "../../utils";
import { ErrorCodes } from "../../constants";

function categoryNotFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "Category not found",
        []
    );
}

function buildTree(rows: CategoryRow[]): CategoryTreeNode[] {
    const nodes = new Map<string, CategoryTreeNode>();
    const roots: CategoryTreeNode[] = [];

    for (const row of rows) {
        nodes.set(row.id, {
            id: row.id,
            name: row.name,
            slug: row.slug,
            sortOrder: row.sortOrder,
            children: []
        });
    }
    for (const row of rows) {
        const node = nodes.get(row.id)!;
        const parent = row.parentId ? nodes.get(row.parentId) : undefined;
        // a child whose parent is filtered out (inactive) is dropped too
        if (row.parentId && !parent) continue;
        if (parent) parent.children.push(node);
        else roots.push(node);
    }
    return roots;
}

export class CategoriesService {
    constructor(private readonly repository: CategoriesRepository) {}

    /** Active categories as a nested tree — the public taxonomy. */
    async getPublicTree(): Promise<CategoryTreeNode[]> {
        const rows = await this.repository.listAll();
        return buildTree(rows.filter((row) => row.isActive));
    }

    /** Every category (including inactive), flat — for the admin UI. */
    async listAllForAdmin(): Promise<CategoryRow[]> {
        return this.repository.listAll();
    }

    async createCategory(dto: CreateCategoryDto): Promise<CategoryRow> {
        const parentId = dto.parentId ?? null;
        if (parentId) {
            const parent = await this.repository.getById(parentId);
            if (!parent) {
                throw new HttpError(
                    400,
                    ErrorCodes.input.invalid.code,
                    "Parent category does not exist",
                    []
                );
            }
        }

        return this.repository.createCategory({
            id: v4(),
            name: dto.name,
            slug: await this.uniqueSlug(dto.name),
            parentId,
            sortOrder: dto.sortOrder ?? 0
        });
    }

    async updateCategory(
        id: string,
        dto: UpdateCategoryDto
    ): Promise<CategoryRow> {
        const category = await this.repository.getById(id);
        if (!category) throw categoryNotFoundError();

        const changes: Parameters<
            CategoriesRepository["updateCategory"]
        >[1] = {};

        if (dto.name !== undefined && dto.name !== category.name) {
            changes.name = dto.name;
            changes.slug = await this.uniqueSlug(dto.name);
        }
        if (dto.sortOrder !== undefined) changes.sortOrder = dto.sortOrder;
        if (dto.isActive !== undefined) changes.isActive = dto.isActive;

        if (dto.parentId !== undefined && dto.parentId !== category.parentId) {
            await this.assertValidParent(id, dto.parentId);
            changes.parentId = dto.parentId;
        }

        if (Object.keys(changes).length === 0) return category;

        const updated = await this.repository.updateCategory(id, changes);
        if (!updated) throw categoryNotFoundError();
        return updated;
    }

    async deleteCategory(id: string): Promise<void> {
        const category = await this.repository.getById(id);
        if (!category) throw categoryNotFoundError();

        if ((await this.repository.countChildren(id)) > 0) {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "This category has subcategories — move or delete them first",
                []
            );
        }

        await this.repository.deleteCategory(id);
    }

    private async assertValidParent(
        id: string,
        newParentId: string | null
    ): Promise<void> {
        if (newParentId === null) return;
        if (newParentId === id) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "A category cannot be its own parent",
                []
            );
        }

        // walk up from the proposed parent — hitting `id` means a cycle
        let current = await this.repository.getById(newParentId);
        if (!current) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Parent category does not exist",
                []
            );
        }
        while (current?.parentId) {
            if (current.parentId === id) {
                throw new HttpError(
                    400,
                    ErrorCodes.input.invalid.code,
                    "Cannot move a category under one of its own subcategories",
                    []
                );
            }
            current = await this.repository.getById(current.parentId);
        }
    }

    private async uniqueSlug(name: string): Promise<string> {
        const base = slugify(name);
        let candidate = base;
        for (let n = 2; await this.repository.getBySlug(candidate); n++) {
            candidate = `${base}-${n}`;
        }
        return candidate;
    }
}
