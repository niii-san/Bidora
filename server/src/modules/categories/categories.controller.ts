import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { CategoriesService } from "./categories.service";
import { ErrorCodes } from "../../constants";
import { ErrorDetail } from "../../types";

const NAME_MIN = 2;
const NAME_MAX = 80;

function validateName(name: unknown, errors: ErrorDetail[]): string {
    const trimmed = String(name ?? "").trim();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) {
        errors.push({
            field: "name",
            code: ErrorCodes.input.invalid.code,
            message: `Category name must be ${NAME_MIN}–${NAME_MAX} characters`
        });
    }
    return trimmed;
}

function validateSortOrder(
    sortOrder: unknown,
    errors: ErrorDetail[]
): number | undefined {
    if (sortOrder === undefined) return undefined;
    const parsed = Number(sortOrder);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10000) {
        errors.push({
            field: "sortOrder",
            code: ErrorCodes.input.invalid.code,
            message: "sortOrder must be an integer between 0 and 10000"
        });
        return undefined;
    }
    return parsed;
}

function throwIfErrors(errors: ErrorDetail[]) {
    if (errors.length > 0) {
        throw new HttpError(
            400,
            ErrorCodes.input.invalid.code,
            "Input validations failed",
            errors
        );
    }
}

export class CategoriesController {
    constructor(private service: CategoriesService) {}

    getTree = asyncHandler(async (req: Request, res: Response) => {
        const categories = await this.service.getPublicTree();

        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Categories", { categories }, req.meta)
            );
    });

    listForAdmin = asyncHandler(async (req: Request, res: Response) => {
        const categories = await this.service.listAllForAdmin();

        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Categories", { categories }, req.meta)
            );
    });

    create = asyncHandler(async (req: Request, res: Response) => {
        const errors: ErrorDetail[] = [];
        const name = validateName(req.body?.name, errors);
        const sortOrder = validateSortOrder(req.body?.sortOrder, errors);
        throwIfErrors(errors);

        const category = await this.service.createCategory({
            name,
            parentId: req.body?.parentId ? String(req.body.parentId) : null,
            sortOrder
        });

        return res
            .status(201)
            .json(
                new HttpSuccess(
                    201,
                    "Category created successfully",
                    { category },
                    req.meta
                )
            );
    });

    update = asyncHandler(async (req: Request, res: Response) => {
        const body = req.body ?? {};
        const errors: ErrorDetail[] = [];

        const name =
            body.name !== undefined
                ? validateName(body.name, errors)
                : undefined;
        const sortOrder = validateSortOrder(body.sortOrder, errors);

        let isActive: boolean | undefined;
        if (body.isActive !== undefined) {
            if (typeof body.isActive !== "boolean") {
                errors.push({
                    field: "isActive",
                    code: ErrorCodes.input.invalid.code,
                    message: "isActive must be a boolean"
                });
            } else {
                isActive = body.isActive;
            }
        }

        throwIfErrors(errors);

        const category = await this.service.updateCategory(
            String(req.params.id),
            {
                name,
                sortOrder,
                isActive,
                parentId:
                    body.parentId === undefined
                        ? undefined
                        : body.parentId === null
                          ? null
                          : String(body.parentId)
            }
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Category updated successfully",
                    { category },
                    req.meta
                )
            );
    });

    remove = asyncHandler(async (req: Request, res: Response) => {
        await this.service.deleteCategory(String(req.params.id));

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Category deleted successfully",
                    null,
                    req.meta
                )
            );
    });
}
