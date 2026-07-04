import { CorsOptions } from "cors";
import { ENV } from "./env";

export const corsOptions: CorsOptions = {
    // allow cookies on cross-origin requests from allowed origins
    credentials: true,
    origin: function (origin, callback) {
        if (!origin) {
            return callback(null, true);
        }
        if (ENV.ALLOWED_ORIGINS.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error("Not allowed by CORS"));
    }
};
