import { Meta } from "./http.type";
import { AuthUser } from "./auth.type";

declare global {
    namespace Express {
        interface Request {
            meta: Meta;
            user?: AuthUser;
        }
    }
}

export {};
