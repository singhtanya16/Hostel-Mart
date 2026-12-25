const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

const {
    createOrder,
    getMyOrders,
    updateOrderStatus,
    getOrderDetails,
    submitPayment,
    verifyPayment,
    confirmExternalOrder
} = require("../controllers/orderController");

// CONFIRM EXTERNAL SHOPPING ORDER
router.put(
    "/:orderId/confirm-external",
    protect,
    confirmExternalOrder
);

// PLACE ORDER
router.post("/create", protect, createOrder);

// GET MY ORDERS
router.get("/my-orders", protect, getMyOrders);

// SUBMIT PAYMENT DETAILS
router.post("/:orderId/payment", protect, submitPayment);

// VERIFY MEMBER PAYMENT (ORGANISER ONLY)
router.put(
    "/:orderId/payment/:memberId/verify",
    protect,
    verifyPayment
);

// UPDATE ORDER STATUS (ADMIN)
router.put("/:orderId/status", protect, admin, updateOrderStatus);

// GET SINGLE ORDER DETAILS
router.get("/:orderId", protect, getOrderDetails);

module.exports = router;