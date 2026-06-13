import { Meta } from "./http.type";
declare global {
    namespace Express {
        interface Request {
            meta: Meta;
        }
    }
}

export {};
