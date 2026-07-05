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
    listing: {
        title: {
            length: {
                min: {
                    value: 5,
                    errorMessage:
                        "Title too short, must be 5 characters or more"
                },
                max: {
                    value: 120,
                    errorMessage:
                        "Title too long, must be 120 characters or less"
                }
            }
        },
        description: {
            length: {
                min: {
                    value: 20,
                    errorMessage:
                        "Description too short, must be 20 characters or more"
                },
                max: {
                    value: 5000,
                    errorMessage:
                        "Description too long, must be 5000 characters or less"
                }
            }
        },
        price: {
            min: {
                value: 10,
                errorMessage: "Price must be at least Rs 10"
            },
            max: {
                value: 100_000_000,
                errorMessage: "Price must be Rs 10,00,00,000 or less"
            }
        },
        durationHours: {
            min: {
                value: 1,
                errorMessage: "Auction must run for at least 1 hour"
            },
            max: {
                value: 336,
                errorMessage: "Auction can run for at most 14 days (336 hours)"
            }
        },
        scheduleAheadDays: {
            max: {
                value: 30,
                errorMessage:
                    "Start time can be at most 30 days in the future"
            }
        },
        antiSnipeSeconds: {
            min: {
                value: 30,
                errorMessage: "Anti-sniping values must be at least 30 seconds"
            },
            max: {
                value: 3600,
                errorMessage:
                    "Anti-sniping values must be at most 3600 seconds (1 hour)"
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
    bid: {
        amount: {
            max: {
                value: 100_000_000,
                errorMessage: "Bid must be Rs 10,00,00,000 or less"
            }
        },
        retractionReason: {
            length: {
                max: {
                    value: 500,
                    errorMessage:
                        "Reason too long, must be 500 characters or less"
                }
            }
        }
    },
    wallet: {
        adjustment: {
            max: {
                value: 100_000_000,
                errorMessage: "Adjustment must be Rs 10,00,00,000 or less"
            }
        },
        reason: {
            length: {
                max: {
                    value: 500,
                    errorMessage:
                        "Reason too long, must be 500 characters or less"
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
