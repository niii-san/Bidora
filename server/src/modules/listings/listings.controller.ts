import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { hashIp } from "../../lib/ip-hash";
import { ListingsService } from "./listings.service";
import { AppRequirements, ErrorCodes } from "../../constants";
import { ErrorDetail, Pagination } from "../../types";
import {
    BROWSE_STATUSES,
    BrowseStatus,
    LISTING_CONDITIONS,
    LISTING_STATUSES,
    ListingCondition,
    ListingInput,
    ListingSort,
    ListingStatus,
    SHIPPING_METHODS,
    SHIPPING_PAYERS,
    ShippingMethod,
    ShippingPayer
} from "./listings.types";

const MAX_PAGE_SIZE = 60;
const RAIL_LIMIT = 12;
const SIMILAR_LIMIT = 8;
const SORTS: ListingSort[] = [
    "newest",
    "ending_soon",
    "price_asc",
    "price_desc",
    "most_bids",
    "relevance"
];

/** Resolves the `status` query param to the set of statuses to browse. */
function parseBrowseStatuses(raw: unknown): BrowseStatus[] {
    if (raw === "all") return BROWSE_STATUSES;
    return BROWSE_STATUSES.includes(raw as BrowseStatus)
        ? [raw as BrowseStatus]
        : ["active"];
}

function buildPagination(
    page: number,
    limit: number,
    total: number
): Pagination {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
    };
}

function fieldError(field: string, message: string): ErrorDetail {
    return { field, code: ErrorCodes.input.invalid.code, message };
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

/**
 * Builds a ListingInput containing only the keys present in the body,
 * validating each provided value. `null` clears an optional field.
 */
function parseListingInput(
    body: Record<string, unknown>,
    errors: ErrorDetail[]
): ListingInput {
    const rules = AppRequirements.listing;
    const input: ListingInput = {};

    if (body.title !== undefined) {
        const title = String(body.title ?? "").trim();
        if (
            title.length < rules.title.length.min.value ||
            title.length > rules.title.length.max.value
        ) {
            errors.push(
                fieldError(
                    "title",
                    title.length < rules.title.length.min.value
                        ? rules.title.length.min.errorMessage
                        : rules.title.length.max.errorMessage
                )
            );
        }
        input.title = title;
    }

    if (body.description !== undefined) {
        if (body.description === null || body.description === "") {
            input.description = null;
        } else {
            const description = String(body.description).trim();
            if (description.length < rules.description.length.min.value) {
                errors.push(
                    fieldError(
                        "description",
                        rules.description.length.min.errorMessage
                    )
                );
            }
            if (description.length > rules.description.length.max.value) {
                errors.push(
                    fieldError(
                        "description",
                        rules.description.length.max.errorMessage
                    )
                );
            }
            input.description = description;
        }
    }

    if (body.categoryId !== undefined) {
        input.categoryId = body.categoryId ? String(body.categoryId) : null;
    }

    if (body.condition !== undefined) {
        if (body.condition === null) {
            input.condition = null;
        } else if (
            LISTING_CONDITIONS.includes(body.condition as ListingCondition)
        ) {
            input.condition = body.condition as ListingCondition;
        } else {
            errors.push(
                fieldError(
                    "condition",
                    `condition must be one of: ${LISTING_CONDITIONS.join(", ")}`
                )
            );
        }
    }

    const priceFields = [
        "startingPrice",
        "reservePrice",
        "buyNowPrice",
        "shippingCost"
    ] as const;
    for (const field of priceFields) {
        if (body[field] === undefined) continue;
        if (body[field] === null) {
            input[field] = null;
            continue;
        }
        const value = Number(body[field]);
        const min = field === "shippingCost" ? 0 : rules.price.min.value;
        if (
            !Number.isInteger(value) ||
            value < min ||
            value > rules.price.max.value
        ) {
            errors.push(
                fieldError(
                    field,
                    field === "shippingCost"
                        ? `shippingCost must be a whole number of rupees (0–${rules.price.max.value})`
                        : value < min
                          ? rules.price.min.errorMessage
                          : rules.price.max.errorMessage
                )
            );
            continue;
        }
        input[field] = value;
    }

    if (body.durationHours !== undefined) {
        if (body.durationHours === null) {
            input.durationHours = null;
        } else {
            const hours = Number(body.durationHours);
            if (
                !Number.isInteger(hours) ||
                hours < rules.durationHours.min.value ||
                hours > rules.durationHours.max.value
            ) {
                errors.push(
                    fieldError(
                        "durationHours",
                        hours < rules.durationHours.min.value
                            ? rules.durationHours.min.errorMessage
                            : rules.durationHours.max.errorMessage
                    )
                );
            } else {
                input.durationHours = hours;
            }
        }
    }

    if (body.scheduledStartAt !== undefined) {
        if (body.scheduledStartAt === null) {
            input.scheduledStartAt = null;
        } else {
            const date = new Date(String(body.scheduledStartAt));
            const maxAhead =
                Date.now() +
                rules.scheduleAheadDays.max.value * 24 * 3600 * 1000;
            if (Number.isNaN(date.getTime())) {
                errors.push(
                    fieldError(
                        "scheduledStartAt",
                        "scheduledStartAt must be a valid date"
                    )
                );
            } else if (date.getTime() < Date.now() - 60_000) {
                errors.push(
                    fieldError(
                        "scheduledStartAt",
                        "Start time cannot be in the past"
                    )
                );
            } else if (date.getTime() > maxAhead) {
                errors.push(
                    fieldError(
                        "scheduledStartAt",
                        rules.scheduleAheadDays.max.errorMessage
                    )
                );
            } else {
                input.scheduledStartAt = date;
            }
        }
    }

    const snipeFields = [
        "antiSnipeWindowSecs",
        "antiSnipeExtensionSecs"
    ] as const;
    for (const field of snipeFields) {
        if (body[field] === undefined) continue;
        if (body[field] === null) {
            input[field] = null;
            continue;
        }
        const value = Number(body[field]);
        if (
            !Number.isInteger(value) ||
            value < rules.antiSnipeSeconds.min.value ||
            value > rules.antiSnipeSeconds.max.value
        ) {
            errors.push(
                fieldError(
                    field,
                    value < rules.antiSnipeSeconds.min.value
                        ? rules.antiSnipeSeconds.min.errorMessage
                        : rules.antiSnipeSeconds.max.errorMessage
                )
            );
            continue;
        }
        input[field] = value;
    }

    if (body.location !== undefined) {
        if (body.location === null || body.location === "") {
            input.location = null;
        } else {
            const location = String(body.location).trim();
            if (location.length > rules.location.length.max.value) {
                errors.push(
                    fieldError(
                        "location",
                        rules.location.length.max.errorMessage
                    )
                );
            }
            input.location = location || null;
        }
    }

    if (body.shippingMethod !== undefined) {
        if (body.shippingMethod === null) {
            input.shippingMethod = null;
        } else if (
            SHIPPING_METHODS.includes(body.shippingMethod as ShippingMethod)
        ) {
            input.shippingMethod = body.shippingMethod as ShippingMethod;
        } else {
            errors.push(
                fieldError(
                    "shippingMethod",
                    `shippingMethod must be one of: ${SHIPPING_METHODS.join(", ")}`
                )
            );
        }
    }

    if (body.shippingPayer !== undefined) {
        if (body.shippingPayer === null) {
            input.shippingPayer = null;
        } else if (
            SHIPPING_PAYERS.includes(body.shippingPayer as ShippingPayer)
        ) {
            input.shippingPayer = body.shippingPayer as ShippingPayer;
        } else {
            errors.push(
                fieldError(
                    "shippingPayer",
                    `shippingPayer must be one of: ${SHIPPING_PAYERS.join(", ")}`
                )
            );
        }
    }

    return input;
}

export class ListingsController {
    constructor(private service: ListingsService) {}

    create = asyncHandler(async (req: Request, res: Response) => {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const errors: ErrorDetail[] = [];

        if (body.title === undefined || String(body.title).trim() === "") {
            errors.push(fieldError("title", "A title is required"));
        }
        const input = parseListingInput(body, errors);
        throwIfErrors(errors);

        const listing = await this.service.createDraft(
            req.user!.id,
            {
                ...input,
                title: input.title!
            },
            hashIp(req.ip)
        );

        return res
            .status(201)
            .json(
                new HttpSuccess(
                    201,
                    "Listing draft created",
                    { listing },
                    req.meta
                )
            );
    });

    update = asyncHandler(async (req: Request, res: Response) => {
        const errors: ErrorDetail[] = [];
        const input = parseListingInput(
            (req.body ?? {}) as Record<string, unknown>,
            errors
        );
        throwIfErrors(errors);

        if (Object.keys(input).length === 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Nothing to update",
                []
            );
        }

        const listing = await this.service.updateListing(
            req.user!,
            String(req.params.id),
            input
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Listing updated", { listing }, req.meta)
            );
    });

    publish = asyncHandler(async (req: Request, res: Response) => {
        const listing = await this.service.publishListing(
            req.user!,
            String(req.params.id)
        );

        const message =
            listing.status === "pending_review"
                ? "Listing submitted for review"
                : listing.status === "scheduled"
                  ? "Listing scheduled"
                  : "Listing published";

        return res
            .status(200)
            .json(new HttpSuccess(200, message, { listing }, req.meta));
    });

    cancel = asyncHandler(async (req: Request, res: Response) => {
        const listing = await this.service.cancelListing(
            req.user!,
            String(req.params.id)
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Listing cancelled",
                    { listing },
                    req.meta
                )
            );
    });

    remove = asyncHandler(async (req: Request, res: Response) => {
        await this.service.deleteListing(req.user!, String(req.params.id));

        return res
            .status(200)
            .json(new HttpSuccess(200, "Listing deleted", null, req.meta));
    });

    // ---- images ----

    addImages = asyncHandler(async (req: Request, res: Response) => {
        const files = (req.files ?? []) as Express.Multer.File[];
        if (files.length === 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [fieldError("images", "At least one image file is required")]
            );
        }

        const images = await this.service.addImages(
            req.user!,
            String(req.params.id),
            files.map((file) => file.buffer)
        );

        return res
            .status(201)
            .json(new HttpSuccess(201, "Images added", { images }, req.meta));
    });

    deleteImage = asyncHandler(async (req: Request, res: Response) => {
        const images = await this.service.deleteImage(
            req.user!,
            String(req.params.id),
            String(req.params.imageId)
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Image deleted", { images }, req.meta)
            );
    });

    reorderImages = asyncHandler(async (req: Request, res: Response) => {
        const imageIds = req.body?.imageIds;
        if (
            !Array.isArray(imageIds) ||
            imageIds.some((id) => typeof id !== "string")
        ) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "imageIds must be an array of image ids",
                []
            );
        }

        const images = await this.service.reorderImages(
            req.user!,
            String(req.params.id),
            imageIds
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Images reordered", { images }, req.meta)
            );
    });

    // ---- reading ----

    browse = asyncHandler(async (req: Request, res: Response) => {
        const query = req.query;
        const page = Math.max(1, parseInt(String(query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(query.limit)) || 24)
        );

        const search =
            typeof query.q === "string" && query.q.trim()
                ? query.q.trim()
                : undefined;
        // relevance is the natural default while searching; newest otherwise
        const sort = SORTS.includes(query.sort as ListingSort)
            ? (query.sort as ListingSort)
            : search
              ? "relevance"
              : "newest";

        const condition = LISTING_CONDITIONS.includes(
            query.condition as ListingCondition
        )
            ? (query.condition as ListingCondition)
            : undefined;

        const minPrice = parseInt(String(query.minPrice));
        const maxPrice = parseInt(String(query.maxPrice));

        const { listings, total } = await this.service.browseListings(
            {
                page,
                limit,
                sort,
                condition,
                statuses: parseBrowseStatuses(query.status),
                minPrice: Number.isNaN(minPrice) ? undefined : minPrice,
                maxPrice: Number.isNaN(maxPrice) ? undefined : maxPrice,
                location:
                    typeof query.location === "string" && query.location.trim()
                        ? query.location.trim()
                        : undefined,
                search,
                category:
                    typeof query.category === "string" && query.category
                        ? query.category
                        : undefined
            },
            req.user ?? null
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Listings",
                    { listings },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    similar = asyncHandler(async (req: Request, res: Response) => {
        const listings = await this.service.similarListings(
            String(req.params.id),
            req.user ?? null,
            SIMILAR_LIMIT
        );
        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Similar listings", { listings }, req.meta)
            );
    });

    rails = asyncHandler(async (req: Request, res: Response) => {
        const rails = await this.service.homepageRails(
            req.user ?? null,
            RAIL_LIMIT
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Homepage rails", rails, req.meta));
    });

    getMine = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );
        const status = LISTING_STATUSES.includes(
            req.query.status as ListingStatus
        )
            ? (req.query.status as ListingStatus)
            : undefined;

        const { listings, total } = await this.service.myListings(
            req.user!.id,
            status,
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Your listings",
                    { listings },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    getOne = asyncHandler(async (req: Request, res: Response) => {
        const listing = await this.service.getListing(
            String(req.params.id),
            req.user ?? null
        );

        return res
            .status(200)
            .json(new HttpSuccess(200, "Listing", { listing }, req.meta));
    });

    // ---- moderation ----

    moderationQueue = asyncHandler(async (req: Request, res: Response) => {
        const page = Math.max(1, parseInt(String(req.query.page)) || 1);
        const limit = Math.min(
            MAX_PAGE_SIZE,
            Math.max(1, parseInt(String(req.query.limit)) || 20)
        );

        const { listings, total } = await this.service.listForModeration(
            page,
            limit
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Listings awaiting review",
                    { listings },
                    req.meta,
                    buildPagination(page, limit, total)
                )
            );
    });

    approve = asyncHandler(async (req: Request, res: Response) => {
        const listing = await this.service.approveListing(
            String(req.params.id)
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Listing approved", { listing }, req.meta)
            );
    });

    reject = asyncHandler(async (req: Request, res: Response) => {
        const reason = String(req.body?.reason ?? "").trim();
        if (!reason || reason.length > 500) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    fieldError(
                        "reason",
                        "A rejection reason is required (max 500 characters)"
                    )
                ]
            );
        }

        const listing = await this.service.rejectListing(
            String(req.params.id),
            reason
        );

        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Listing rejected", { listing }, req.meta)
            );
    });
}
