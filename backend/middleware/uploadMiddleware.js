const multer = require("multer");
const path = require("path");

// STORAGE CONFIGURATION
const storage = multer.diskStorage({

    destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../uploads"));
},

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" + Math.round(Math.random() * 1E9);

        cb(
            null,
            "upi-qr-" + uniqueName + path.extname(file.originalname).toLowerCase()
        );
    }

});

// ALLOW ONLY IMAGE FILES
const fileFilter = (req, file, cb) => {

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG and WEBP images are allowed."));
    }

};

// MULTER CONFIGURATION
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024
    }
});

module.exports = upload;