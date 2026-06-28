import { AuthRepository } from "./auth.repository";
import { v4 } from "uuid";
import { SignupDto } from "./auth.dto";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";

export class AuthService {
    constructor(private readonly repository: AuthRepository) {}

    async singupUser(dto: SignupDto) {
        const createUserPayload = {
            id: v4(),
            fullName: dto.fullName,
            phoneNumber: dto.phoneNumber,
            emailAddress: dto.emailAddress,
            isEmailAddressVerified: false,
            password: dto.password
        };

        const emailAlreadyExists = await this.repository.findUserByEmailAddress(
            dto.emailAddress
        );
        if (emailAlreadyExists)
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "This email address is already linked to another account",
                [
                    {
                        field: "emailAddress",
                        code: "",
                        message: ""
                    }
                ]
            );

        const user = await this.repository.createUser(createUserPayload);

        return user;
    }
}
