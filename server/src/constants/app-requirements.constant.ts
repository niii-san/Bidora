const AppRequirements = {
    auth: {
        fullName: {
            length: {
                max: {
                    value: 32,
                    errorMessage:
                        "Full name too long, must be 32 characters or less"
                },
                min: {
                    value: 1,
                    errorMessage:
                        "Full name too short, must be 1 characters or more"
                }
            }
        },
        password: {
            length: {
                max: {
                    value: 24,
                    errorMessage:
                        "Password too long, must be 24 characters or less"
                },
                min: {
                    value: 8,
                    errorMessage:
                        "Password too short, must be 8 characters or longer"
                }
            }
        }
    }
};

export { AppRequirements };
