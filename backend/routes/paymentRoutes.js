const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const { uploadPaymentScreenshot } = require("../config/cloudinary");

const {
    updateUpiDetails,
    getOrganiserUpiDetails,
    uploadUpiQr,
    setGroupUPI,
    submitGroupPayment,
    getGroupPayments,
    getGroupPaymentDetails, 
    verifyGroupPayment,
    getMyGroupPayment,
    checkGroupPaymentCompletion,
    startPaymentRound
} = require("../controllers/paymentController");

// SAVE UPI DETAILS
router.put("/update", protect, updateUpiDetails);

// SET GROUP UPI DETAILS
router.put(
    "/group/:groupCode/upi",
    protect,
    setGroupUPI
);

// START PAYMENT ROUND
router.post(
    "/group/:groupCode/start",
    protect,
    startPaymentRound
);

// SUBMIT MEMBER PAYMENT WITH OPTIONAL SCREENSHOT
router.post(
    "/group/:groupCode/submit",
    protect,
    (req, res, next) => {
        uploadPaymentScreenshot.single("paymentScreenshot")(
            req,
            res,
            (err) => {
                if (err) {
                    console.error("PAYMENT SCREENSHOT UPLOAD ERROR:", err);

                    return res.status(400).json({
                        success: false,
                        message: err.message || "Screenshot upload failed."
                    });
                }

                next();
            }
        );
    },
    submitGroupPayment
);

// GET ORGANISER PAYMENT DETAILS (GROUP MEMBERS)
router.get(
    "/group/:groupCode/payment-details",
    protect,
    getGroupPaymentDetails
);

// GET ALL GROUP PAYMENTS (ORGANISER ONLY)
router.get(
    "/group/:groupCode",
    protect,
    getGroupPayments
);
router.get(
    "/group/:groupCode/my-payment",
    protect,
    getMyGroupPayment
);
// CHECK GROUP PAYMENT COMPLETION
router.get(
    "/group/:groupCode/completion",
    protect,
    checkGroupPaymentCompletion
);
// VERIFY OR REJECT GROUP PAYMENT
router.put(
    "/group/:groupCode/:paymentId/verify",
    protect,
    verifyGroupPayment
);

// GET ORGANISER UPI DETAILS
router.get("/:orderId/details", protect, getOrganiserUpiDetails);

// UPLOAD QR CODE
router.post(
    "/upload-qr",
    protect,
    (req, res, next) => {
        upload.single("qrCode")(req, res, (err) => {
            if (err) {
                console.error("MULTER QR UPLOAD ERROR:", err);

                return res.status(400).json({
                    success: false,
                    message: err.message || "QR upload failed."
                });
            }

            next();
        });
    },
    uploadUpiQr
);

module.exports = router;