const mongoose = require("mongoose");

const platformSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        unique: true,
        enum: [
            "Blinkit",
            "Zepto",
            "Swiggy Instamart",
            "Flipkart Minutes"
        ]
    },

    slug: {
        type: String,
        required: true,
        unique: true
    },

    website: {
        type: String,
        required: true
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

const Platform = mongoose.model("Platform", platformSchema);

module.exports = Platform;