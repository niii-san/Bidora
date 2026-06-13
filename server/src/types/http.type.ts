export type Meta = {
    requestId: string;
    timestamp: string;
    version: string;
};

export type Pagination = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
};
export type ErrorDetail = {
    field?: string;
    code: string;
    message: string;
};
