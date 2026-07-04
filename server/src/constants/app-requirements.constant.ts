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
        emailAddress: {
            pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                errorMessage: "Enter a valid email address"
            },
            length: {
                max: {
                    value: 254,
                    errorMessage:
                        "Email address too long, must be 254 characters or less"
                }
            }
        },
        phoneNumber: {
            pattern: {
                value: /^\+?[\d\s\-()]{7,20}$/,
                errorMessage: "Enter a valid phone number"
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
        },
        lockout: {
            durationMs: {
                value: 15 * 60 * 1000,
                errorMessage:
                    "Account temporarily locked due to too many failed login attempts. Try again in 15 minutes."
            }
        }
    }
};

export { AppRequirements };
