import { Router } from "express";
import { requireAuth } from "../../middlewares";
import { messagingController } from "./messaging.composition";

// Private order thread — mounted under /orders alongside the orders router.
export const orderMessagesRouter = Router();
orderMessagesRouter.get(
    "/:id/messages",
    requireAuth,
    messagingController.listOrderMessages
);
orderMessagesRouter.post(
    "/:id/messages",
    requireAuth,
    messagingController.postOrderMessage
);

// Public Q&A — mounted under /listings. Reading is open; asking needs auth.
export const listingQuestionsRouter = Router();
listingQuestionsRouter.get(
    "/:id/questions",
    messagingController.listQuestions
);
listingQuestionsRouter.post(
    "/:id/questions",
    requireAuth,
    messagingController.askQuestion
);

// Seller answers a question — mounted at /questions.
export const questionsRouter = Router();
questionsRouter.post(
    "/:id/answer",
    requireAuth,
    messagingController.answerQuestion
);
