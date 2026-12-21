
import mongoose from "mongoose";
import argon2 from "argon2";
import { GMAIL_EMAIL_REGEX } from "../utils/emailPolicy.js";

const userSchema = new mongoose.Schema(
    {
        // 1. BASIC INFORMATION
        firstName: {
            type: String,
            required: [true, "First name is required"],
            trim: true,
            minlength: 2,
            maxlength: 50,
        },

        lastName: {
            type: String,
            required: [true, "Last name is required"],
            trim: true,
            minlength: 2,
            maxlength: 50,
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                GMAIL_EMAIL_REGEX,
                "Please provide a valid Gmail address",
            ],
        },

        phone: {
            type: String,
            trim: true,
            default: null,
        },

        // 2. AUTHENTICATION
        password: {
            type: String,
            minlength: 8,
            select: false,
            required: function () {
                return ["LOCAL", "BOTH"].includes(this.authProvider);
            },
        },

        authProvider: {
            type: String,
            enum: ["LOCAL", "GOOGLE", "BOTH"],
            default: "LOCAL",
        },

        googleId: {
            type: String,
            trim: true,
            sparse: true,
            unique: true,
        },

        // 3. USER ROLE
        role: {
            type: String,
            enum: ["ADMIN", "USER"],
            default: "USER",
        },

        // 4. ACCOUNT STATUS
        status: {
            type: String,
            enum: ["ACTIVE", "SUSPENDED", "DELETED"],
            default: "ACTIVE",
        },

        // 5. EMAIL VERIFICATION
        isEmailVerified: {
            type: Boolean,
            default: false,
        },

        emailVerificationCodeHash: {
            type: String,
            select: false,
        },

        emailVerificationExpires: {
            type: Date,
            select: false,
        },

        emailVerificationAttempts: {
            type: Number,
            default: 0,
            select: false,
        },

        emailVerificationLastSentAt: {
            type: Date,
            default: null,
            select: false,
        },

        emailVerificationDeliveryPending: {
            type: Boolean,
            default: false,
            select: false,
        },

        // 6. PASSWORD RESET
        passwordResetCodeHash: {
            type: String,
            select: false,
        },

        passwordResetExpires: {
            type: Date,
            select: false,
        },

        passwordResetAttempts: {
            type: Number,
            default: 0,
            select: false,
        },

        passwordResetLastSentAt: {
            type: Date,
            default: null,
            select: false,
        },

        passwordResetTokenHash: {
            type: String,
            default: undefined,
            select: false,
        },

        passwordResetTokenExpires: {
            type: Date,
            default: undefined,
            select: false,
        },

        passwordChangedAt: {
            type: Date,
            default: null,
        },

        // 7. LOGIN SECURITY
        loginAttempts: {
            type: Number,
            default: 0,
            select: false,
        },

        lockUntil: {
            type: Date,
            default: null,
            select: false,
        },

        lastLoginAt: {
            type: Date,
            default: null,
        },

        // 8. USER PROFILE
        profile: {
            avatar: {
                type: String,
                default: null,
            },

            city: {
                type: String,
                trim: true,
                default: null,
            },

            country: {
                type: String,
                default: "Somalia",
            },

            bio: {
                type: String,
                maxlength: 300,
                default: "",
            },
        },

        // 9. STUDENT PREFERENCES
        studentPreferences: {
            interests: {
                type: [String],
                default: [],
            },

            strengths: {
                type: [String],
                default: [],
            },

            careerGoals: {
                type: [String],
                default: [],
            },

            preferredStudyMode: {
                type: String,
                enum: ["FULL_TIME", "PART_TIME", "ONLINE", "ANY"],
                default: "ANY",
            },
        },

        // 10. SAVED FACULTIES
        savedFaculties: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Faculty",
            },
        ],
    },
    {
        timestamps: true,

        toJSON: {
            virtuals: true,

            transform: function (doc, ret) {
                delete ret.password;
                delete ret.googleId;

                // EMAIL VERIFICATION
                delete ret.emailVerificationCodeHash;
                delete ret.emailVerificationExpires;
                delete ret.emailVerificationAttempts;
                delete ret.emailVerificationLastSentAt;
                delete ret.emailVerificationDeliveryPending;

                // PASSWORD RESET
                delete ret.passwordResetCodeHash;
                delete ret.passwordResetExpires;
                delete ret.passwordResetAttempts;
                delete ret.passwordResetLastSentAt;
                delete ret.passwordResetTokenHash;
                delete ret.passwordResetTokenExpires;

                // LOGIN SECURITY
                delete ret.loginAttempts;
                delete ret.lockUntil;

                return ret;
            },
        },
    }
);

// 11. HASH PASSWORD USING ARGON2ID
userSchema.pre("save", async function () {
    if (!this.isModified("password") || !this.password) {
        return;
    }

    this.password = await argon2.hash(this.password, {
        type: argon2.argon2id,
    });
});

// 12. COMPARE PASSWORD
userSchema.methods.comparePassword = async function (candidatePassword) {
    if (!this.password) {
        return false;
    }

    return await argon2.verify(this.password, candidatePassword);
};

// 13. FULL NAME VIRTUAL
userSchema.virtual("fullName").get(function () {
    return `${this.firstName} ${this.lastName}`;
});

// 14. EXPORT MODEL
const User = mongoose.model("User", userSchema);

export default User;
