import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { AnalyticsService } from "./analytics.service";

export class AnalyticsController {
    constructor(private service: AnalyticsService) {}

    seller = asyncHandler(async (req: Request, res: Response) => {
        const analytics = await this.service.sellerAnalytics(req.user!.id);
        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Seller analytics", { analytics }, req.meta)
            );
    });

    admin = asyncHandler(async (req: Request, res: Response) => {
        const analytics = await this.service.adminAnalytics();
        return res
            .status(200)
            .json(
                new HttpSuccess(200, "Admin analytics", { analytics }, req.meta)
            );
    });
}
