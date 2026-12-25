const User = require("../models/user");

const admin = async (req, res, next) => {
    try {

        const user = await User.findById(req.user.id);
        
        console.log("Logged-in User ID:", req.user.id);
        console.log("User Email:", user?.email);
        console.log("User Role:", JSON.stringify(user?.role));

        if (!user) {
            return res.status(401).json({
                message: "User not found."
            });
        }

        if (user.role !== "admin") {
            return res.status(403).json({
                message: "Access denied. Admin privileges required."
            });
        }

        next();

    } catch (error) {

        res.status(500).json({
            message: "Authorization failed.",
            error: error.message
        });

    }
};

module.exports = admin;