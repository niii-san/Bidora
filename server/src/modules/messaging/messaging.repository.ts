import { asc, eq } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";

export class MessagingRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    // ---- order threads ----

    async insertOrderMessage(row: {
        id: string;
        orderId: string;
        senderId: string;
        body: string;
    }) {
        await this.db.insert(this.schema.orderMessagesTable).values(row);
    }

    async listOrderMessages(orderId: string) {
        const messages = this.schema.orderMessagesTable;
        const users = this.schema.usersTable;
        return this.db
            .select({
                id: messages.id,
                senderId: messages.senderId,
                senderName: users.fullName,
                body: messages.body,
                createdAt: messages.createdAt
            })
            .from(messages)
            .innerJoin(users, eq(users.id, messages.senderId))
            .where(eq(messages.orderId, orderId))
            .orderBy(asc(messages.createdAt));
    }

    // ---- listing Q&A ----

    async insertQuestion(row: {
        id: string;
        listingId: string;
        askerId: string;
        question: string;
    }) {
        await this.db.insert(this.schema.listingQuestionsTable).values(row);
    }

    async listQuestions(listingId: string) {
        const questions = this.schema.listingQuestionsTable;
        const users = this.schema.usersTable;
        return this.db
            .select({
                id: questions.id,
                askerId: questions.askerId,
                askerName: users.fullName,
                question: questions.question,
                answer: questions.answer,
                answeredAt: questions.answeredAt,
                createdAt: questions.createdAt
            })
            .from(questions)
            .innerJoin(users, eq(users.id, questions.askerId))
            .where(eq(questions.listingId, listingId))
            .orderBy(asc(questions.createdAt));
    }

    async getQuestionById(id: string) {
        const [row] = await this.db
            .select()
            .from(this.schema.listingQuestionsTable)
            .where(eq(this.schema.listingQuestionsTable.id, id))
            .limit(1);
        return row;
    }

    async answerQuestion(id: string, answer: string) {
        await this.db
            .update(this.schema.listingQuestionsTable)
            .set({ answer, answeredAt: new Date() })
            .where(eq(this.schema.listingQuestionsTable.id, id));
    }
}
