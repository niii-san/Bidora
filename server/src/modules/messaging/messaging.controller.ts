import { Request, Response } from "express";
import { asyncHandler, HttpSuccess } from "../../utils";
import { MessagingService } from "./messaging.service";

export class MessagingController {
    constructor(private service: MessagingService) {}

    // ---- order threads ----

    listOrderMessages = asyncHandler(async (req: Request, res: Response) => {
        const messages = await this.service.listOrderMessages(
            req.user!.id,
            String(req.params.id)
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Messages", { messages }, req.meta));
    });

    postOrderMessage = asyncHandler(async (req: Request, res: Response) => {
        const message = await this.service.postOrderMessage(
            req.user!.id,
            String(req.params.id),
            req.body?.body
        );
        return res
            .status(201)
            .json(new HttpSuccess(201, "Message sent", { message }, req.meta));
    });

    // ---- listing Q&A ----

    listQuestions = asyncHandler(async (req: Request, res: Response) => {
        const questions = await this.service.listQuestions(
            String(req.params.id)
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Questions", { questions }, req.meta));
    });

    askQuestion = asyncHandler(async (req: Request, res: Response) => {
        const question = await this.service.askQuestion(
            req.user!.id,
            String(req.params.id),
            req.body?.question
        );
        return res
            .status(201)
            .json(
                new HttpSuccess(201, "Question posted", { question }, req.meta)
            );
    });

    answerQuestion = asyncHandler(async (req: Request, res: Response) => {
        const question = await this.service.answerQuestion(
            req.user!.id,
            String(req.params.id),
            req.body?.answer
        );
        return res
            .status(200)
            .json(new HttpSuccess(200, "Answer posted", { question }, req.meta));
    });
}
