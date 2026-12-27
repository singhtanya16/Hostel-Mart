const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({

    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group",
        required: true
    },

    groupCode: {
        type: String,
        required: true
    },

    // IDENTIFIES ONE EXTERNAL ORDER / PAYMENT CYCLE
    paymentCycleId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        index: true
    },
    member: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    paymentRoundNumber: {
        type: Number,
        required: true,
        min: 1
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    // ORIGINAL CONTRIBUTION FOR THIS PAYMENT ROUND
    originalAmount: {
        type: Number,
        required: true,
        min: 0
    },

    // ADDITIONAL AMOUNT REQUIRED AFTER BILL RECALCULATION
    additionalAmountDue: {
        type: Number,
        default: 0,
        min: 0
    },
    upiTransactionRef: {
        type: String,
        default: null,
        trim: true
    },

    paymentScreenshot: {
        type: String,
        default: null
    },

    status: {
        type: String,
        enum: [
            "Pending",
            "Submitted",
            "Verified",
            "Rejected",
            "Settled"
        ],
        default: "Pending"
    },

    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    verifiedAt: {
        type: Date,
        default: null
    }

}, { timestamps: true });


// One payment record per member per group
paymentSchema.index(
    { group: 1, member: 1, paymentRoundNumber: 1 },
    { unique: true }
);

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;