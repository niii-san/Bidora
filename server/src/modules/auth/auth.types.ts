import { UserRole } from "../../types";

interface CreateUserType {
    id: string;
    fullName: string;
    phoneNumber: string;
    emailAddress: string;
    isEmailAddressVerified: boolean;
    password: string;
    role: UserRole;
}

export { CreateUserType };
