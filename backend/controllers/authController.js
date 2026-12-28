const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendEmail } = require("../config/email");

// ================= REGISTER USER =================

const registerUser = async (req, res) => {
    try {

        const { name, college, email, password } = req.body;

        // CHECK EMPTY FIELDS
        if (!name || !college || !email || !password) {
            return res.status(400).json({
                message: "All fields are required."
            });
        }

        if (name.trim().length < 2 || college.trim().length < 2) {
            return res.status(400).json({
                message: "Enter a valid name and college name."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // CHECK EXISTING USER
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered."
            });
        }

        // HASH PASSWORD
        const hashedPassword = await bcrypt.hash(password, 10);


        // GENERATE EMAIL VERIFICATION TOKEN
        const verificationToken = crypto.randomBytes(32).toString("hex");

        const hashedVerificationToken = crypto
            .createHash("sha256")
            .update(verificationToken)
            .digest("hex");

        // CREATE USER
        const user = await User.create({

            name: name.trim(),
            college: college.trim(),
            email: normalizedEmail,
            password: hashedPassword,

            isEmailVerified: false,

            emailVerificationToken: hashedVerificationToken,

            emailVerificationExpires: Date.now() + 24 * 60 * 60 * 1000

        });
        // SEND EMAIL VERIFICATION LINK
        const verificationLink =
            `${process.env.FRONTEND_URL}/verify-email.html?token=${verificationToken}`;

        await sendEmail({
            to: normalizedEmail,
            subject: "Verify Your HostelMart Account",

            html: `
        <div style="font-family: Arial; padding: 20px;">
            <h2>Welcome to HostelMart!</h2>

            <p>Hello ${name.trim()},</p>

            <p>Please verify your email address to activate your account.</p>

            <a href="${verificationLink}"
               style="
                   display: inline-block;
                   padding: 12px 20px;
                   background: #dc2626;
                   color: white;
                   text-decoration: none;
                   border-radius: 5px;
               ">
                Verify Email
            </a>

            <p>This link expires in 24 hours.</p>

            <p>If you did not create this account, ignore this email.</p>
        </div>
    `
        });
        res.status(201).json({

            success: true,
            message: "Registration successful!",

            user: {
                id: user._id,
                name: user.name,
                college: user.college,
                email: user.email
            }

        });

    } catch (error) {

        console.error("Registration Error:", error);

        res.status(500).json({
            message: "Registration failed.",
            error: error.message
        });

    }
};

// ================= VERIFY EMAIL =================

const verifyEmail = async (req, res) => {
    try {

        const { token } = req.query;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: "Verification token is required."
            });
        }

        // HASH RECEIVED TOKEN
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // FIND USER
        const user = await User.findOne({
            emailVerificationToken: hashedToken,
            emailVerificationExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Verification link is invalid or expired."
            });
        }

        // VERIFY EMAIL
        user.isEmailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationExpires = null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Email verified successfully. You can now login."
        });

    } catch (error) {

        console.error("Email Verification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Email verification failed."
        });

    }
};

// ================= FORGOT PASSWORD =================

const forgotPassword = async (req, res) => {
    try {

        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email address is required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail,
            isEmailVerified: { $ne: false }
        });

        // GENERIC RESPONSE TO PROTECT ACCOUNT PRIVACY
        const successMessage =
            "If an eligible account exists, a password reset link will be sent to your email.";

        if (!user) {
            return res.status(200).json({
                success: true,
                message: successMessage
            });
        }

        // GENERATE RESET TOKEN
        const resetToken = crypto.randomBytes(32).toString("hex");

        const hashedResetToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.passwordResetToken = hashedResetToken;

        // TOKEN EXPIRES AFTER 1 HOUR
        user.passwordResetExpires = Date.now() + 60 * 60 * 1000;

        await user.save();

        // CREATE RESET LINK
        const resetLink =
            `${process.env.FRONTEND_URL}/reset-password.html?token=${resetToken}`;

        // SEND RESET EMAIL
        await sendEmail({

            to: normalizedEmail,

            subject: "Reset Your HostelMart Password",

            html: `
                <div style="font-family: Arial; padding: 20px;">
                    <h2>Password Reset Request</h2>

                    <p>Hello ${user.name},</p>

                    <p>We received a request to reset your HostelMart password.</p>

                    <a href="${resetLink}"
                       style="
                           display: inline-block;
                           padding: 12px 20px;
                           background: #dc2626;
                           color: white;
                           text-decoration: none;
                           border-radius: 5px;
                       ">
                        Reset Password
                    </a>

                    <p>This link expires in 1 hour.</p>

                    <p>If you did not request this, ignore this email.</p>
                </div>
            `

        });

        return res.status(200).json({
            success: true,
            message: successMessage
        });

    } catch (error) {

        console.error("Forgot Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process password reset request."
        });

    }
};

// ================= RESET PASSWORD =================

const resetPassword = async (req, res) => {
    try {

        const { token, password } = req.body;

        if (!token || !password) {
            return res.status(400).json({
                success: false,
                message: "Token and new password are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        // HASH RECEIVED TOKEN
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // FIND USER WITH VALID RESET TOKEN
        const user = await User.findOne({
            passwordResetToken: hashedToken,
            passwordResetExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Password reset link is invalid or expired."
            });
        }

        // HASH NEW PASSWORD
        user.password = await bcrypt.hash(password, 10);

        // INVALIDATE RESET TOKEN
        user.passwordResetToken = null;
        user.passwordResetExpires = null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successful. You can now login."
        });

    } catch (error) {

        console.error("Reset Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reset password."
        });

    }
};

// ================= LOGIN USER =================

const loginUser = async (req, res) => {
    try {

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        // FIND USER
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        // CHECK PASSWORD
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }
        // REQUIRE EMAIL VERIFICATION
        if (user.isEmailVerified === false) {
            return res.status(403).json({
                success: false,
                message: "Please verify your email before logging in. Check your inbox."
            });
        }
        // GENERATE JWT
        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d",
                algorithm: "HS256"
            }
        );

        res.status(200).json({

            success: true,
            message: "Login successful!",

            token,

            user: {
                id: user._id,
                name: user.name,
                college: user.college || "",
                email: user.email
            }

        });

    } catch (error) {

        console.error("Login Error:", error);

        res.status(500).json({
            message: "Login failed.",
            error: error.message
        });

    }
};


module.exports = {
    registerUser,
    loginUser,
    verifyEmail,
    forgotPassword,
    resetPassword
};