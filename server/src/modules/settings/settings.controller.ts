import { Request, Response } from "express";
import { asyncHandler, HttpError, HttpSuccess } from "../../utils";
import { SettingsService } from "./settings.service";
import { ErrorCodes } from "../../constants";

export class SettingsController {
    constructor(private service: SettingsService) {}

    getSettings = asyncHandler(async (req: Request, res: Response) => {
        const settings = await this.service.getSettings();

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Platform settings",
                    { settings },
                    req.meta
                )
            );
    });

    updateSettings = asyncHandler(async (req: Request, res: Response) => {
        const body = req.body ?? {};
        const errors: {
            field: string;
            code: string;
            message: string;
        }[] = [];
        const invalid = (field: string, message: string) =>
            errors.push({
                field,
                code: ErrorCodes.input.invalid.code,
                message
            });

        if (typeof body.preModerationEnabled !== "boolean") {
            invalid("preModerationEnabled", "preModerationEnabled must be a boolean");
        }

        const fee = body.platformFeePercent;
        if (!Number.isInteger(fee) || fee < 0 || fee > 100) {
            invalid(
                "platformFeePercent",
                "platformFeePercent must be a whole number 0–100"
            );
        }

        // anti-snipe defaults: both-or-neither, positive when set
        const win = body.defaultAntiSnipeWindowSecs;
        const ext = body.defaultAntiSnipeExtensionSecs;
        const winSet = win !== null && win !== undefined;
        const extSet = ext !== null && ext !== undefined;
        if (winSet !== extSet) {
            invalid(
                "defaultAntiSnipeWindowSecs",
                "Set both the anti-snipe window and extension, or neither"
            );
        }
        if (winSet && (!Number.isInteger(win) || win < 1 || win > 3600)) {
            invalid("defaultAntiSnipeWindowSecs", "Window must be 1–3600 seconds");
        }
        if (extSet && (!Number.isInteger(ext) || ext < 1 || ext > 3600)) {
            invalid(
                "defaultAntiSnipeExtensionSecs",
                "Extension must be 1–3600 seconds"
            );
        }

        if (errors.length > 0) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                errors
            );
        }

        const settings = await this.service.updateSettings({
            preModerationEnabled: body.preModerationEnabled,
            platformFeePercent: fee,
            defaultAntiSnipeWindowSecs: winSet ? win : null,
            defaultAntiSnipeExtensionSecs: extSet ? ext : null
        });

        return res
            .status(200)
            .json(
                new HttpSuccess(
                    200,
                    "Settings updated successfully",
                    { settings },
                    req.meta
                )
            );
    });
}
