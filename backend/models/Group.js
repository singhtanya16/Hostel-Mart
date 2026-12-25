const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema({

    groupCode: {
        type: String,
        required: true,
        unique: true
    },
college: {
    type: String,
    trim: true,
    default: "Not specified"
},
    selectedPlatform: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Platform",
        default: null
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },

    status: {
        type: String,
        enum: ["Open", "Payment", "OrderPlaced", "Completed", "Cancelled"],
        default: "Open"
    },
    // PAYMENT ROUND TIMING
    paymentRoundStartedAt: {
        type: Date,
        default: null
    },

    paymentDeadline: {
        type: Date,
        default: null
    },

    // PAYMENT ROUND COUNTER
    paymentRoundNumber: {
        type: Number,
        default: 0,
        min: 0
    },
    // ACTIVE EXTERNAL ORDER PAYMENT CYCLE
    paymentCycleId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },

    // EXTERNAL CART BILL DETAILS
    actualExternalBill: {
        type: Number,
        min: 0,
        default: null
    },

    verifiedProductSubtotal: {
        type: Number,
        min: 0,
        default: null
    },

    billConfirmedAt: {
        type: Date,
        default: null
    },
// EXTERNAL ORDER DETAILS
externalOrderId: {
    type: String,
    trim: true,
    default: null
},

externalOrderPlacedAt: {
    type: Date,
    default: null
},

externalOrderConfirmedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
},

    // ORGANISER PAYMENT DETAILS
    upiId: {
        type: String,
        trim: true,
        default: null
    },

    accountHolderName: {
        type: String,
        trim: true,
        default: null
    },

    qrCode: {
        type: String,
        default: null
    },

    paymentsEnabled: {
        type: Boolean,
        default: false
    },

    members: [
        {
            userId: {
                type: mongoose.Schema.Types.ObjectId,
                required: true
            },

            name: {
                type: String,
                required: true
            },

            email: {
                type: String,
                required: true
            },
college: {
    type: String,
    trim: true,
    default: ""
},
            items: [
                {
                    // EXISTING PRODUCT ID
                    productId: {
                        type: Number,
                        required: false
                    },

                    // PRODUCT INFORMATION
                    name: {
                        type: String,
                        required: true
                    },

                    // EXTERNAL PRODUCT LINK
                    productUrl: {
                        type: String,
                        trim: true,
                        default: null
                    },

                    // SHOPPING PLATFORM
                    platform: {
                        type: String,
                        enum: [
                            "Blinkit",
                            "Zepto",
                            "Swiggy Instamart",
                            "Flipkart Minutes",
                            "Other"
                        ],
                        default: "Other"
                    },

                    // AUTOMATICALLY FETCHED PRICE
                    price: {
                        type: Number,
                        min: 0,
                        default: null
                    },

                    priceStatus: {
                        type: String,
                        enum: [
                            "Available",
                            "Unavailable",
                            "Pending"
                        ],
                        default: "Pending"
                    },


                    // PRODUCT VERIFICATION
                    priceVerifiedByOrganiser: {
                        type: Boolean,
                        default: false
                    },

                    verifiedAt: {
                        type: Date,
                        default: null
                    },

                    quantity: {
                        type: Number,
                        default: 1,
                        min: 1
                    }
                }
            ]
        }
    ]

}, {
    timestamps: true
});

const Group = mongoose.model("Group", groupSchema);

module.exports = Group;