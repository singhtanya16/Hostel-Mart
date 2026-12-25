const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

    productId: {
        type: Number,
        required: true,
        unique: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },

    image: {
        type: String,
        default: ""
    },

    category: {
        type: String,
        default: "General"
    },

    inStock: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

const Product = mongoose.model("Product", productSchema);

module.exports = Product;