const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    college: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },

    // UPI PAYMENT DETAILS
    upiDetails: {
        upiId: {
            type: String,
            trim: true,
            default: ""
        },

        accountHolderName: {
            type: String,
            trim: true,
            default: ""
        },

        qrCode: {
            type: String,
            default: ""
        }
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("User", userSchema);