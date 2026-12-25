const User = require("../models/user");
const Order = require("../models/Order");

// GET ALL USERS
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");

        res.status(200).json({
            message: "Users fetched successfully!",
            totalUsers: users.length,
            users
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch users.",
            error: error.message
        });
    }
};

// GET ALL ORDERS
const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "All orders fetched successfully!",
            totalOrders: orders.length,
            orders
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch orders.",
            error: error.message
        });
    }
};

module.exports = {
    getAllUsers,
    getAllOrders
};