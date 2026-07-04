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
        const { preModerationEnabled } = req.body ?? {};

        if (typeof preModerationEnabled !== "boolean") {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Input validations failed",
                [
                    {
                        field: "preModerationEnabled",
                        code: ErrorCodes.input.invalid.code,
                        message: "preModerationEnabled must be a boolean"
                    }
                ]
            );
        }

        const settings = await this.service.updateSettings({
            preModerationEnabled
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
