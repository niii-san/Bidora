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
    },
    profile: {
        bio: {
            length: {
                max: {
                    value: 500,
                    errorMessage: "Bio too long, must be 500 characters or less"
                }
            }
        },
        location: {
            length: {
                max: {
                    value: 120,
                    errorMessage:
                        "Location too long, must be 120 characters or less"
                }
            }
        }
    },
    media: {
        image: {
            allowedMimeTypes: {
                value: ["image/jpeg", "image/png", "image/webp"],
                errorMessage: "Only JPEG, PNG or WebP images are allowed"
            }
        },
        avatar: {
            maxSizeMb: {
                value: 5,
                errorMessage: "Avatar image must be 5 MB or smaller"
            },
            maxDimension: { value: 512 }
        },
        listingImage: {
            maxSizeMb: {
                value: 10,
                errorMessage: "Listing images must be 10 MB or smaller"
            },
            maxDimension: { value: 1600 },
            thumbnailDimension: { value: 400 },
            count: {
                min: {
                    value: 1,
                    errorMessage: "A listing needs at least 1 image"
                },
                max: {
                    value: 8,
                    errorMessage: "A listing can have at most 8 images"
                }
            }
        },
        kycDocument: {
            maxSizeMb: {
                value: 10,
                errorMessage: "Document image must be 10 MB or smaller"
            },
            maxDimension: { value: 2400 }
        }
    }
};

export { AppRequirements };
