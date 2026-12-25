const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({

    groupCode: {
        type: String,
        required: true
    },

    placedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    // GROUP MEMBERS AND THEIR PAYMENTS
    members: [
        {
            userId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true
            },

            name: {
                type: String,
                required: true
            },

            contribution: {
                type: Number,
                required: true,
                min: 0
            },
            originalContribution: {
                type: Number,
                default: 0,
                min: 0
            },

            amountPaid: {
                type: Number,
                default: 0,
                min: 0
            },

            outstandingAmount: {
                type: Number,
                default: 0,
                min: 0
            },

            excessAmount: {
                type: Number,
                default: 0,
                min: 0
            },
            paymentStatus: {
                type: String,
                enum: ["Pending", "Submitted", "Paid"],
                default: "Pending"
            },

            transactionReference: {
                type: String,
                default: ""
            },

            paymentSubmittedAt: {
                type: Date,
                default: null
            },

            paymentVerifiedAt: {
                type: Date,
                default: null
            }
        }
    ],

    // ORDER ITEMS
    items: [
        {
            productId: Number,
            name: String,
            price: Number,
            quantity: Number
        }
    ],

    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },

    // GROUP PAYMENT SUMMARY
    totalCollected: {
        type: Number,
        default: 0,
        min: 0
    },

    paymentStatus: {
        type: String,
        enum: ["Pending", "Partially Paid", "Fully Paid"],
        default: "Pending"
    },

    // EXTERNAL SHOPPING PLATFORM DETAILS

    selectedPlatform: {
        name: {
            type: String,
            enum: [
                "Blinkit",
                "Zepto",
                "Swiggy Instamart",
                "Flipkart Minutes"
            ],
            default: null
        },

        website: {
            type: String,
            default: ""
        }
    },

    externalOrderReference: {
        type: String,
        default: ""
    },

    actualOrderAmount: {
        type: Number,
        min: 0,
        default: 0
    },

    externalOrderPlacedAt: {
        type: Date,
        default: null
    },

    // DELIVERY STATUS
    status: {
        type: String,
        enum: [
            "Placed",
            "Confirmed",
            "Preparing",
            "Out for Delivery",
            "Delivered"
        ],
        default: "Placed"
    }

}, {
    timestamps: true
});

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;