const Group = require("../models/Group");
const Payment = require("../models/Payment");
const Order = require("../models/Order");
const mongoose = require("mongoose");
const User = require("../models/user");

// SAVE OR UPDATE UPI DETAILS
const updateUpiDetails = async (req, res) => {
    try {
        const { upiId, accountHolderName, qrCode } = req.body;

        if (!upiId || !accountHolderName) {
            return res.status(400).json({
                message: "UPI ID and account holder name are required."
            });
        }

        const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;

        if (!upiRegex.test(upiId.trim())) {
            return res.status(400).json({
                message: "Please enter a valid UPI ID."
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                upiDetails: {
                    upiId: upiId.trim(),
                    accountHolderName: accountHolderName.trim(),
                    qrCode: qrCode || ""
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.status(200).json({
            message: "UPI details saved successfully!",
            upiDetails: user.upiDetails
        });

    } catch (error) {
        console.error("Update UPI Details Error:", error);

        res.status(500).json({
            message: "Failed to save UPI details."
        });
    }
};


// GET ORGANISER'S UPI DETAILS
const getOrganiserUpiDetails = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const isMember = order.members.some(
            member => member.userId.toString() === req.user.id
        );

        if (!isMember) {
            return res.status(403).json({
                message: "You are not a member of this order."
            });
        }

        const organiser = await User.findById(order.placedBy)
            .select("name upiDetails");

        if (
    !organiser ||
    (!organiser.upiDetails?.upiId &&
     !organiser.upiDetails?.qrCode)
) {
    return res.status(404).json({
        message: "Organiser's payment details are not available."
    });
}

        res.status(200).json({
            message: "Organiser payment details fetched successfully!",
            organiser: {
                name: organiser.name,
                upiId: organiser.upiDetails.upiId,
                accountHolderName:
                    organiser.upiDetails.accountHolderName,
                qrCode: organiser.upiDetails.qrCode
            }
        });

    } catch (error) {
        console.error("Fetch UPI Details Error:", error);

        res.status(500).json({
            message: "Failed to fetch payment details."
        });
    }
};


// UPLOAD GROUP-SPECIFIC UPI QR CODE
const uploadUpiQr = async (req, res) => {
    try {
        const { groupCode } = req.body;

        if (!groupCode) {
            return res.status(400).json({
                message: "Group code is required."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Please upload a QR code image."
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the group organiser can upload the QR code."
            });
        }

        if (group.status !== "Open") {
            return res.status(400).json({
                message: "QR code cannot be changed during an active order."
            });
        }

        group.qrCode = `/uploads/${req.file.filename}`;

        await group.save();

        res.status(200).json({
            success: true,
            message: "Group QR code uploaded successfully!",
            qrCode: group.qrCode
        });

    } catch (error) {
        console.error("QR Upload Error:", error);

        res.status(500).json({
            message: "Failed to upload QR code."
        });
    }
};


// SET GROUP PAYMENT DETAILS
const setGroupUPI = async (req, res) => {
    try {
        const { groupCode } = req.params;
        const { upiId, accountHolderName } = req.body;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the organiser can set payment details."
            });
        }

        if (group.status !== "Open") {
            return res.status(400).json({
                message: "Payment details cannot be changed during an active order."
            });
        }

        const cleanUpiId = upiId ? upiId.trim() : "";

        const cleanAccountName = accountHolderName
            ? accountHolderName.trim()
            : "";

        const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;

        if (cleanUpiId && !upiRegex.test(cleanUpiId)) {
            return res.status(400).json({
                message: "Please enter a valid UPI ID."
            });
        }

        // AT LEAST ONE PAYMENT METHOD IS REQUIRED
        if (!cleanUpiId && !group.qrCode) {
            return res.status(400).json({
                message: "Please enter a UPI ID or upload a QR code."
            });
        }

        group.upiId = cleanUpiId;
        group.accountHolderName = cleanAccountName;
        group.paymentsEnabled = true;

        await group.save();
console.log("PAYMENT SETTINGS SAVED:", {
    groupCode: group.groupCode,
    upiId: group.upiId,
    qrCode: group.qrCode,
    paymentsEnabled: group.paymentsEnabled
});
        return res.status(200).json({
            success: true,
            message: "Payment details saved successfully!",
            upiId: group.upiId,
            accountHolderName: group.accountHolderName,
            qrCode: group.qrCode,
            paymentsEnabled: group.paymentsEnabled
        });

    } catch (error) {
        console.error("Set Group Payment Details Error:", error);

        return res.status(500).json({
            message: "Failed to save payment details.",
            error: error.message
        });
    }
};


// START 5-MINUTE PAYMENT ROUND (ORGANISER ONLY)
const startPaymentRound = async (req, res) => {
    try {
        const { groupCode } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the organiser can start the payment round."
            });
        }

        if (group.status !== "Open") {
            return res.status(400).json({
                message: "Payment round cannot be started for this group."
            });
        }

        if (
    !group.paymentsEnabled ||
    (!group.upiId && !group.qrCode)
) {
    return res.status(400).json({
        message: "Please configure a UPI ID or upload a QR code first."
    });
}

        // CHECK EXTERNAL BILL CONFIRMATION
        if (
            group.actualExternalBill === null ||
            group.actualExternalBill === undefined ||
            !group.billConfirmedAt ||
            group.verifiedProductSubtotal === null ||
            group.verifiedProductSubtotal === undefined
        ) {
            return res.status(400).json({
                message: "Organiser must confirm the actual external bill first."
            });
        }

        // FETCH ALL GROUP PRODUCTS
        const allItems = group.members.flatMap(
            member => member.items || []
        );

        if (allItems.length === 0) {
            return res.status(400).json({
                message: "Add products before starting payments."
            });
        }

        // VALIDATE PRODUCT PRICES AND QUANTITIES
        const invalidPrice = allItems.some(item =>
            item.price === null ||
            item.price === undefined ||
            !Number.isFinite(Number(item.price)) ||
            Number(item.price) <= 0 ||
            !Number.isSafeInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1 ||
            item.priceVerifiedByOrganiser !== true
        );

        if (invalidPrice) {
            return res.status(400).json({
                message: "All product prices must be verified before starting payments."
            });
        }

        // CONVERT RUPEES TO PAISE
        const toPaise = amount =>
            Math.round(Number(amount) * 100);

        // CALCULATE VERIFIED PRODUCT SUBTOTAL
        const currentProductSubtotal = allItems.reduce(
            (total, item) =>
                total + toPaise(item.price) * item.quantity,
            0
        );

        // CHECK WHETHER PRODUCTS HAVE CHANGED
        if (
            currentProductSubtotal !==
            toPaise(group.verifiedProductSubtotal)
        ) {
            return res.status(400).json({
                message: "Product prices or quantities have changed. Please confirm the external bill again."
            });
        }

        // VALIDATE ACTUAL EXTERNAL BILL
        const actualBillPaise = toPaise(
            group.actualExternalBill
        );

        if (
            !Number.isSafeInteger(currentProductSubtotal) ||
            !Number.isSafeInteger(actualBillPaise) ||
            actualBillPaise < 0
        ) {
            return res.status(400).json({
                message: "Invalid external bill calculation."
            });
        }

        if (actualBillPaise < currentProductSubtotal) {
            return res.status(400).json({
                message: "Actual external bill cannot be lower than the verified product subtotal."
            });
        }

     // ENSURE CURRENT PAYMENT CYCLE EXISTS
if (!group.paymentCycleId) {
    return res.status(400).json({
        success: false,
        message: "Payment cycle not found. Please confirm the external bill again."
    });
}

// FETCH VERIFIED PAYMENTS FROM THIS EXTERNAL ORDER ONLY
const previousPayments = await Payment.find({
    group: group._id,
    paymentCycleId: group.paymentCycleId,
    status: "Verified"
});

        // CALCULATE EACH MEMBER'S PRODUCT SUBTOTAL
        const memberCalculations = group.members.map(member => {

            const subtotalPaise = (member.items || []).reduce(
                (total, item) =>
                    total + toPaise(item.price) * item.quantity,
                0
            );

            return {
                memberId: member.userId,
                name: member.name,
                subtotalPaise
            };

        }).filter(member => member.subtotalPaise > 0);

        if (memberCalculations.length === 0) {
            return res.status(400).json({
                message: "No members have products requiring payment."
            });
        }

        // SPLIT ADDITIONAL CHARGES EQUALLY
        const additionalChargesPaise =
            actualBillPaise - currentProductSubtotal;

        const baseShare = Math.trunc(
            additionalChargesPaise /
            memberCalculations.length
        );

        const remainder =
            additionalChargesPaise -
            baseShare * memberCalculations.length;

        memberCalculations.forEach((member, index) => {

            const extraPaise =
                baseShare +
                (
                    index < Math.abs(remainder)
                        ? Math.sign(remainder)
                        : 0
                );

            member.contributionPaise =
                member.subtotalPaise + extraPaise;

        });

        // CHECK CONTRIBUTIONS
        if (
            memberCalculations.some(
                member => member.contributionPaise < 0
            )
        ) {
            return res.status(400).json({
                message: "The external bill is too low to calculate non-negative member contributions."
            });
        }

        // VERIFY CONTRIBUTION TOTAL
        const calculatedTotal = memberCalculations.reduce(
            (total, member) =>
                total + member.contributionPaise,
            0
        );

        if (calculatedTotal !== actualBillPaise) {
            return res.status(400).json({
                message: "Contribution calculation mismatch."
            });
        }

        // CALCULATE PREVIOUSLY PAID AMOUNTS
        for (const member of memberCalculations) {

            const previouslyPaidPaise = previousPayments
                .filter(payment =>
                    payment.member.toString() ===
                    member.memberId.toString()
                )
                .reduce(
                    (total, payment) =>
                        total + toPaise(payment.amount),
                    0
                );

            member.previouslyPaidPaise =
                previouslyPaidPaise;

            member.outstandingPaise = Math.max(
                0,
                member.contributionPaise -
                previouslyPaidPaise
            );
        }

        // FIND NEXT PAYMENT ROUND NUMBER
        const latestPayment = await Payment.findOne({
            group: group._id
        }).sort({
            paymentRoundNumber: -1
        });

        const previousRoundNumber = Math.max(
            Number(group.paymentRoundNumber || 0),
            Number(latestPayment?.paymentRoundNumber || 0)
        );

        const nextRoundNumber = previousRoundNumber + 1;

        // CREATE PAYMENT RECORDS
        const paymentRecords = [];

        for (const member of memberCalculations) {

            const outstandingAmount =
                member.outstandingPaise / 100;

            // ALREADY SETTLED THROUGH PREVIOUS PAYMENTS
            if (member.outstandingPaise <= 0) {

                paymentRecords.push({
                    group: group._id,
                    groupCode: group.groupCode,
                    paymentCycleId: group.paymentCycleId,
                    member: member.memberId,
                    paymentRoundNumber: nextRoundNumber,
                    amount: 0,
                    originalAmount:
                        member.contributionPaise / 100,
                    additionalAmountDue: 0,
                    status: "Settled"
                });

                continue;
            }

            // PAYMENT STILL REQUIRED
            paymentRecords.push({
                group: group._id,
                groupCode: group.groupCode,
                paymentCycleId: group.paymentCycleId,
                member: member.memberId,
                paymentRoundNumber: nextRoundNumber,
                amount: outstandingAmount,
                originalAmount:
                    member.contributionPaise / 100,
                additionalAmountDue:
                    member.previouslyPaidPaise > 0
                        ? outstandingAmount
                        : 0,
                status: "Pending"
            });
        }

        // PREPARE PAYMENT DEADLINE
        const startedAt = new Date();

        const deadline = new Date(
            startedAt.getTime() + 5 * 60 * 1000
        );

        // SAVE PAYMENT RECORDS
        await Payment.insertMany(paymentRecords);

        // UPDATE GROUP
        group.paymentRoundNumber = nextRoundNumber;
        group.status = "Payment";
        group.paymentRoundStartedAt = startedAt;
        group.paymentDeadline = deadline;

        await group.save();

        res.status(200).json({
            success: true,
            message: "Payment round started successfully.",
            paymentRoundNumber: nextRoundNumber,
            actualExternalBill: actualBillPaise / 100,
            verifiedProductSubtotal:
                currentProductSubtotal / 100,
            additionalCharges:
                additionalChargesPaise / 100,
            totalMembers: memberCalculations.length,
            membersRequiredToPay:
                paymentRecords.filter(
                    payment => payment.status === "Pending"
                ).length,
            paymentRoundStartedAt: startedAt,
            paymentDeadline: deadline
        });

    } catch (error) {
        console.error("Start Payment Round Error:", error);

        res.status(500).json({
            message: "Failed to start the payment round.",
            error: error.message
        });
    }
};


// SUBMIT MEMBER PAYMENT
const submitGroupPayment = async (req, res) => {
    try {
        const { groupCode } = req.params;
        const { upiTransactionRef } = req.body || {};

        const transactionRef = 
            typeof upiTransactionRef === "string"
                ? upiTransactionRef.trim()
                : "";

        const paymentScreenshot = req.file
            ? req.file.path
            : null;

        // REQUIRE AT LEAST ONE PAYMENT PROOF
        if (!transactionRef && !paymentScreenshot) {
            return res.status(400).json({
                message: "Please provide a transaction reference or payment screenshot."
            });
        }

        // VALIDATE TRANSACTION REFERENCE IF PROVIDED
        if (transactionRef.length > 100) {
            return res.status(400).json({
                message: "Transaction reference cannot exceed 100 characters."
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        if (group.status !== "Payment") {
            return res.status(400).json({
                message: "This group is not in an active payment cycle."
            });
        }

        if (
            !group.paymentsEnabled ||
            (!group.upiId && !group.qrCode)
        ) {
            return res.status(400).json({
                message: "Group payments are not enabled yet."
            });
        }

        const member = group.members.find(
            m => m.userId.toString() === req.user.id
        );

        if (!member) {
            return res.status(403).json({
                message: "You are not a member of this group."
            });
        }

        // FETCH CURRENT ROUND PAYMENT
        const payment = await Payment.findOne({
            group: group._id,
            member: req.user.id,
            paymentRoundNumber: group.paymentRoundNumber
        });

        if (!payment) {
            return res.status(404).json({
                message: "No payment record found for the current round."
            });
        }

        if (payment.status === "Settled") {
            return res.status(400).json({
                message: "Your contribution is already settled."
            });
        }

        if (payment.status === "Verified") {
            return res.status(400).json({
                message: "Your payment has already been verified."
            });
        }

        if (payment.status === "Submitted") {
            return res.status(400).json({
                message: "Your payment is already submitted and awaiting verification."
            });
        }

        if (payment.status !== "Pending") {
            return res.status(400).json({
                message: "This payment cannot be submitted."
            });
        }

        if (payment.amount <= 0) {
            return res.status(400).json({
                message: "No outstanding payment is required."
            });
        }

        // SAVE PAYMENT PROOFS
        payment.upiTransactionRef = transactionRef || null;

        if (paymentScreenshot) {
            payment.paymentScreenshot = paymentScreenshot;
        }

        payment.status = "Submitted";

        await payment.save();

        res.status(200).json({
            success: true,
            message: "Payment proof submitted successfully!",
            payment: {
                amount: payment.amount,
                paymentRoundNumber: payment.paymentRoundNumber,
                upiTransactionRef: payment.upiTransactionRef,
                paymentScreenshot: payment.paymentScreenshot,
                status: payment.status
            }
        });

    } catch (error) {
        console.error("Submit Group Payment Error:", error);

        res.status(500).json({
            message: "Failed to submit payment proof.",
            error: error.message
        });
    }
};
    

// GET ALL GROUP PAYMENTS (ORGANISER ONLY)
const getGroupPayments = async (req, res) => {
    try {
        const { groupCode } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the group organiser can view payments."
            });
        }

        const payments = await Payment.find({
            group: group._id
        })
            .populate("member", "name email")
            .populate("verifiedBy", "name")
            .sort({
                paymentRoundNumber: 1,
                createdAt: 1
            });

        res.status(200).json({
            success: true,
            message: "Group payments fetched successfully!",
            groupCode: group.groupCode,
            currentPaymentRound: group.paymentRoundNumber,
            totalPayments: payments.length,
            payments
        });

    } catch (error) {
        console.error("Get Group Payments Error:", error);

        res.status(500).json({
            message: "Failed to fetch group payments.",
            error: error.message
        });
    }
};


// GET GROUP ORGANISER PAYMENT DETAILS (GROUP MEMBERS)
const getGroupPaymentDetails = async (req, res) => {
    try {
        const { groupCode } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        // CHECK WHETHER USER BELONGS TO THIS GROUP
        const isMember = group.members.some(member =>
            member.userId.toString() === req.user.id
        );

        if (!isMember) {
            return res.status(403).json({
                message: "Only group members can view payment details."
            });
        }

        if (!group.paymentsEnabled) {
            return res.status(400).json({
                message: "Organiser has not enabled group payments yet."
            });
        }

        res.status(200).json({
            success: true,
            message: "Organiser payment details fetched successfully!",
            groupCode: group.groupCode,
            upiId: group.upiId,
            accountHolderName: group.accountHolderName,
            qrCode: group.qrCode
        });

    } catch (error) {
        console.error("Get Group Payment Details Error:", error);

        res.status(500).json({
            message: "Failed to fetch organiser payment details.",
            error: error.message
        });
    }
};


// VERIFY OR REJECT GROUP PAYMENT (ORGANISER ONLY)
const verifyGroupPayment = async (req, res) => {
    try {
        const { groupCode, paymentId } = req.params;
        const { status } = req.body;

        if (!["Verified", "Rejected"].includes(status)) {
            return res.status(400).json({
                message: "Status must be Verified or Rejected."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(paymentId)) {
            return res.status(400).json({
                message: "Invalid payment ID."
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the group organiser can verify payments."
            });
        }

        if (group.status !== "Payment") {
    return res.status(400).json({
        message: "This group is not in an active payment cycle."
    });
}

        const payment = await Payment.findOne({
            _id: paymentId,
            group: group._id,
            paymentRoundNumber: group.paymentRoundNumber
        });

        if (!payment) {
            return res.status(404).json({
                message: "Current-round payment not found."
            });
        }

        if (payment.status !== "Submitted") {
            return res.status(400).json({
                message: "Only submitted payments can be reviewed."
            });
        }

        payment.status = status;

        if (status === "Verified") {
            payment.verifiedBy = req.user.id;
            payment.verifiedAt = new Date();
        } else {
            payment.verifiedBy = null;
            payment.verifiedAt = null;
        }

        await payment.save();

        res.status(200).json({
            success: true,
            message: `Payment ${status.toLowerCase()} successfully!`,
            payment
        });

    } catch (error) {
        console.error("Verify Group Payment Error:", error);

        res.status(500).json({
            message: "Failed to review payment.",
            error: error.message
        });
    }
};


// GET LOGGED-IN MEMBER'S CURRENT PAYMENT STATUS
const getMyGroupPayment = async (req, res) => {
    try {
        const { groupCode } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        const isMember = group.members.some(
            member => member.userId.toString() === req.user.id
        );

        if (!isMember) {
            return res.status(403).json({
                message: "You are not a member of this group."
            });
        }

        const payment = await Payment.findOne({
            group: group._id,
            member: req.user.id,
            paymentRoundNumber: group.paymentRoundNumber
        });

        res.status(200).json({
            success: true,
            paymentRoundNumber: group.paymentRoundNumber,
            payment
        });

    } catch (error) {
        console.error("Get My Group Payment Error:", error);

        res.status(500).json({
            message: "Failed to fetch your payment status."
        });
    }
};


// CHECK GROUP PAYMENT COMPLETION
const checkGroupPaymentCompletion = async (req, res) => {
    try {
        const { groupCode } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        const isMember = group.members.some(
            member => member.userId.toString() === req.user.id
        );

        if (!isMember) {
            return res.status(403).json({
                message: "You are not a member of this group."
            });
        }

        const payments = await Payment.find({
            group: group._id,
            paymentRoundNumber: group.paymentRoundNumber
        });

        const allPaymentsSettled =
            payments.length > 0 &&
            payments.every(payment =>
                ["Verified", "Settled"].includes(payment.status)
            );

        res.status(200).json({
            success: true,
            paymentRoundNumber: group.paymentRoundNumber,
            allPaymentsVerified: allPaymentsSettled,
            message: allPaymentsSettled
                ? "All group contributions are settled."
                : "Some group payments are still pending verification."
        });

    } catch (error) {
        console.error("Check Group Payment Completion Error:", error);

        res.status(500).json({
            message: "Failed to check group payment completion.",
            error: error.message
        });
    }
};


// EXPORT PAYMENT CONTROLLERS
module.exports = {
    startPaymentRound,
    updateUpiDetails,
    getOrganiserUpiDetails,
    uploadUpiQr,
    setGroupUPI,
    verifyGroupPayment,
    getGroupPayments,
    submitGroupPayment,
    getMyGroupPayment,
    checkGroupPaymentCompletion,
    getGroupPaymentDetails
};