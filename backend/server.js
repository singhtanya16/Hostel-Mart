const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

// Import Routes and Middleware
const authRoutes = require("./routes/authRoutes");
const protect = require("./middleware/authMiddleware");
const groupRoutes = require("./routes/groupRoutes");
const orderRoutes = require("./routes/orderRoutes");
const productRoutes = require("./routes/productRoutes");
const adminRoutes = require("./routes/adminRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const platformRoutes = require("./routes/platformRoutes");
const {
    startPaymentRoundScheduler
} = require("./services/paymentRoundScheduler");

// Initialize Express
const app = express();

// ===============================
// MIDDLEWARE
// ===============================

app.use(cors());
app.use(express.json());

// SERVE UPLOADED IMAGES
app.use("/uploads", express.static(path.join(__dirname, "uploads")));


// ===============================
// ROUTES
// ===============================

app.use("/api/auth", authRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/products", productRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/platforms", platformRoutes);

// ===============================
// MONGODB CONNECTION
// ===============================

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully!");

        // START PAYMENT ROUND SCHEDULER
        startPaymentRoundScheduler();
    })
    .catch((error) => {
        console.error("MongoDB Connection Failed:", error);
    });

// ===============================
// PUBLIC TEST ROUTE
// ===============================

app.get("/", (req, res) => {
    res.send("HostelMart Backend is Running!");
});

// ===============================
// PROTECTED PROFILE ROUTE
// ===============================

app.get("/api/auth/profile", protect, (req, res) => {
    res.status(200).json({
        message: "Protected route accessed successfully!",
        userId: req.user.id
    });
});

// ===============================
// START SERVER
// ===============================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`HostelMart server running on port ${PORT}`);
});