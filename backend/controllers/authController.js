const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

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

        // CREATE USER
        const user = await User.create({

            name: name.trim(),
            college: college.trim(),
            email: normalizedEmail,
            password: hashedPassword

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
    loginUser
};