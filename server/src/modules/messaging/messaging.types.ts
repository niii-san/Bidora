export interface OrderMessageView {
    id: string;
    senderId: string;
    senderName: string;
    body: string;
    createdAt: Date;
    /** true when the viewer sent this message */
    mine: boolean;
}

export interface ListingQuestionView {
    id: string;
    askerId: string;
    askerName: string;
    question: string;
    answer: string | null;
    answeredAt: Date | null;
    createdAt: Date;
}
