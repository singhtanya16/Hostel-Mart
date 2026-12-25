const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

const {
    getAllUsers,
    getAllOrders
} = require("../controllers/adminController");

// GET ALL USERS (ADMIN ONLY)
router.get("/users", protect, admin, getAllUsers);

// GET ALL ORDERS (ADMIN ONLY)
router.get("/orders", protect, admin, getAllOrders);

module.exports = router;