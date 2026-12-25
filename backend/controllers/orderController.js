const mongoose = require("mongoose");
const Order = require("../models/Order");
const Group = require("../models/Group");
const Payment = require("../models/Payment");

// CREATE ORDER
const createOrder = async (req, res) => {
    try {
        const { groupCode } = req.body;

        // CHECK GROUP CODE
        if (!groupCode) {
            return res.status(400).json({
                message: "Group code is required."
            });
        }

        // FIND GROUP AND LOAD SELECTED PLATFORM
        const group = await Group.findOne({ groupCode })
            .populate("selectedPlatform", "name website");

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        // CHECK GROUP MEMBERSHIP
        const isMember = group.members.some(
            member => member.userId.toString() === req.user.id
        );

        if (!isMember) {
            return res.status(403).json({
                message: "You are not a member of this group."
            });
        }

        // CHECK SELECTED SHOPPING PLATFORM
        if (!group.selectedPlatform) {
            return res.status(400).json({
                message: "Please select a shopping platform first."
            });
        }

        // IDENTIFY MEMBERS WHO MUST PAY
        const membersWhoMustPay = group.members.filter(member => {

            const contribution = (member.items || []).reduce(
                (total, item) =>
                    total + Number(item.price) * Number(item.quantity),
                0
            );

            return contribution > 0;
        });

        if (membersWhoMustPay.length === 0) {
            return res.status(400).json({
                message: "No group contributions found."
            });
        }

        // CHECK VERIFIED PAYMENTS
        const payments = await Payment.find({
            group: group._id
        });

        const allVerified = membersWhoMustPay.every(member => {

            const payment = payments.find(
                p => p.member.toString() === member.userId.toString()
            );

            return payment && payment.status === "Verified";
        });

        if (!allVerified) {
            return res.status(400).json({
                message: "All member payments must be verified before creating the order."
            });
        }

        // CALCULATE GROUP TOTAL AND COLLECT ITEMS
        let groupTotal = 0;
        const allItems = [];

        group.members.forEach(member => {

            (member.items || []).forEach(item => {

                groupTotal += Number(item.price) * Number(item.quantity);

                allItems.push({
                    productId: item.productId,
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity
                });

            });

        });

        // CHECK MINIMUM TARGET
        if (groupTotal < 200) {
            return res.status(400).json({
                message: `Add ₹${200 - groupTotal} more to reach the ₹200 target.`
            });
        }

        if (allItems.length === 0) {
            return res.status(400).json({
                message: "Your group cart is empty."
            });
        }

        // CALCULATE MEMBER CONTRIBUTIONS
        const members = group.members.map(member => {

            const contribution = (member.items || []).reduce(
                (total, item) =>
                    total + Number(item.price) * Number(item.quantity),
                0
            );

            return {
                userId: member.userId,
                name: member.name,
                contribution
            };

        });

        // CREATE ORDER IN MONGODB
        const order = await Order.create({

            groupCode,
            placedBy: req.user.id,
            members,
            items: allItems,
            totalAmount: groupTotal,

            selectedPlatform: {
                name: group.selectedPlatform.name,
                website: group.selectedPlatform.website
            }

        });

        // CLEAR GROUP CART AFTER ORDER CREATION
        group.members.forEach(member => {
            member.items = [];
        });

        await group.save();

        res.status(201).json({
            message: "Order placed successfully!",
            order
        });

    } catch (error) {

        console.error("Create Order Error:", error);

        res.status(500).json({
            message: "Failed to place order.",
            error: error.message
        });

    }
};

// GET ALL ORDERS FOR LOGGED-IN USER AND THEIR GROUPS
const getMyOrders = async (req, res) => {
    try {

        const orders = await Order.find({
            $or: [
                { placedBy: req.user.id },
                { "members.userId": req.user.id }
            ]
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "Group orders fetched successfully!",
            totalOrders: orders.length,
            orders
        });

    } catch (error) {

        console.error("Get Orders Error:", error);

        res.status(500).json({
            message: "Failed to fetch orders.",
            error: error.message
        });

    }
};

// UPDATE ORDER STATUS
const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        const allowedStatuses = [
            "Placed",
            "Confirmed",
            "Preparing",
            "Out for Delivery",
            "Delivered"
        ];

        // Validate status
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status."
            });
        }

        // Find order
        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        // Update status
        order.status = status;
        await order.save();

        res.status(200).json({
            message: "Order status updated successfully!",
            order
        });

    } catch (error) {
        console.error("Update Order Status Error:", error);

        res.status(500).json({
            message: "Failed to update order status.",
            error: error.message
        });
    }
};

// GET SINGLE ORDER DETAILS
const getOrderDetails = async (req, res) => {
    try {
        const { orderId } = req.params;

        // Find order only if user placed it or belongs to it
        const order = await Order.findOne({
            _id: orderId,
            $or: [
                { placedBy: req.user.id },
                { "members.userId": req.user.id }
            ]
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        res.status(200).json({
            message: "Order details fetched successfully!",
            order
        });

    } catch (error) {
        console.error("Get Order Details Error:", error);

        res.status(500).json({
            message: "Failed to fetch order details.",
            error: error.message
        });
    }
};
// STUDENT SUBMITS PAYMENT DETAILS
const submitPayment = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { transactionReference } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        if (
            !transactionReference ||
            !transactionReference.trim()
        ) {
            return res.status(400).json({
                message: "Transaction reference is required."
            });
        }

        if (transactionReference.trim().length > 100) {
            return res.status(400).json({
                message: "Transaction reference is too long."
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        const member = order.members.find(
            m => m.userId.toString() === req.user.id
        );

        if (!member) {
            return res.status(403).json({
                message: "You are not a member of this order."
            });
        }

        if (member.contribution <= 0) {
            return res.status(400).json({
                message: "You have no payment contribution."
            });
        }

        if (member.paymentStatus === "Paid") {
            return res.status(400).json({
                message: "Your payment has already been verified."
            });
        }

        member.transactionReference =
            transactionReference.trim();

        member.paymentStatus = "Submitted";
        member.paymentSubmittedAt = new Date();

        await order.save();

        res.status(200).json({
            message: "Payment details submitted successfully. Awaiting organiser verification.",
            order
        });

    } catch (error) {
        console.error("Submit Payment Error:", error);

        res.status(500).json({
            message: "Failed to submit payment details."
        });
    }
};


// ORGANISER VERIFIES MEMBER PAYMENT
const verifyPayment = async (req, res) => {
    try {
        const { orderId, memberId } = req.params;

        if (
            !mongoose.Types.ObjectId.isValid(orderId) ||
            !mongoose.Types.ObjectId.isValid(memberId)
        ) {
            return res.status(400).json({
                message: "Invalid order or member ID."
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        // Only the order organiser can verify payments
        if (order.placedBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the group organiser can verify payments."
            });
        }

        const member = order.members.find(
            m => m.userId.toString() === memberId
        );

        if (!member) {
            return res.status(404).json({
                message: "Group member not found."
            });
        }

        if (member.paymentStatus === "Paid") {
            return res.status(400).json({
                message: "Payment is already verified."
            });
        }

        if (member.paymentStatus !== "Submitted") {
            return res.status(400).json({
                message: "Member has not submitted payment details."
            });
        }

        // Verify payment
        member.paymentStatus = "Paid";
        member.paymentVerifiedAt = new Date();

        // Calculate verified collection
        order.totalCollected = order.members.reduce(
            (total, m) => {
                return total +
                    (m.paymentStatus === "Paid"
                        ? m.contribution
                        : 0);
            },
            0
        );

        // Update overall payment status
        if (order.totalCollected >= order.totalAmount) {
            order.paymentStatus = "Fully Paid";
        } else if (order.totalCollected > 0) {
            order.paymentStatus = "Partially Paid";
        } else {
            order.paymentStatus = "Pending";
        }

        await order.save();

        res.status(200).json({
            message: "Member payment verified successfully!",
            totalCollected: order.totalCollected,
            paymentStatus: order.paymentStatus,
            order
        });

    } catch (error) {
        console.error("Verify Payment Error:", error);

        res.status(500).json({
            message: "Failed to verify payment."
        });
    }
};
 // CONFIRM EXTERNAL SHOPPING ORDER
const confirmExternalOrder = async (req, res) => {
    try {

        const { orderId } = req.params;

        const {
            externalOrderReference,
            actualOrderAmount
        } = req.body;

        // VALIDATE ORDER ID
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID."
            });
        }

        // VALIDATE EXTERNAL ORDER REFERENCE
        if (
            typeof externalOrderReference !== "string" ||
            !externalOrderReference.trim()
        ) {
            return res.status(400).json({
                message: "External order reference is required."
            });
        }

        if (externalOrderReference.trim().length > 100) {
            return res.status(400).json({
                message: "External order reference is too long."
            });
        }

        // VALIDATE ACTUAL AMOUNT
        if (
            actualOrderAmount === undefined ||
            !Number.isFinite(Number(actualOrderAmount)) ||
            Number(actualOrderAmount) <= 0
        ) {
            return res.status(400).json({
                message: "Enter a valid actual order amount."
            });
        }

        // FIND ORDER
        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        // FIND GROUP USING ORDER'S GROUP CODE
        const group = await Group.findOne({
            groupCode: order.groupCode
        }).populate("selectedPlatform", "name website");

        if (!group) {
            return res.status(404).json({
                message: "Group not found."
            });
        }

        // ONLY ORGANISER CAN CONFIRM
        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Only the group organiser can confirm the external order."
            });
        }

        // CHECK SELECTED PLATFORM
        if (!group.selectedPlatform) {
            return res.status(400).json({
                message: "Select a shopping platform first."
            });
        }

        // PREVENT DUPLICATE CONFIRMATION
        if (order.externalOrderReference) {
            return res.status(400).json({
                message: "External order has already been confirmed."
            });
        }

        // CHECK MEMBERS WHO MUST PAY
        const membersWhoMustPay = order.members.filter(
            member => Number(member.contribution) > 0
        );

        if (membersWhoMustPay.length === 0) {
            return res.status(400).json({
                message: "No member contributions found."
            });
        }

        // CHECK PAYMENT VERIFICATION
        const payments = await Payment.find({
            group: group._id
        });

        const allVerified = membersWhoMustPay.every(member => {

            const payment = payments.find(
                p => p.member.toString() === member.userId.toString()
            );

            return payment && payment.status === "Verified";
        });

        if (!allVerified) {
            return res.status(400).json({
                message: "All member payments must be verified first."
            });
        }

        // SAVE EXTERNAL ORDER DETAILS
        order.selectedPlatform = {
            name: group.selectedPlatform.name,
            website: group.selectedPlatform.website
        };

        order.externalOrderReference =
            externalOrderReference.trim();

        order.actualOrderAmount =
            Number(actualOrderAmount);

        order.externalOrderPlacedAt = new Date();

        order.status = "Confirmed";

        await order.save();

        res.status(200).json({
            success: true,
            message: "External group order confirmed successfully!",
            order
        });

    } catch (error) {

        console.error("Confirm External Order Error:", error);

        res.status(500).json({
            message: "Failed to confirm external order.",
            error: error.message
        });

    }
};
module.exports = {
    createOrder,
    getMyOrders,
    updateOrderStatus,
    getOrderDetails,
    submitPayment,
    verifyPayment,
    confirmExternalOrder
};

