const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

console.log("CLOUDINARY CONFIG CHECK:", {
    cloudNameLoaded: Boolean(process.env.CLOUDINARY_CLOUD_NAME),
    apiKeyLoaded: Boolean(process.env.CLOUDINARY_API_KEY),
    apiKeyLength: process.env.CLOUDINARY_API_KEY?.length,
    apiSecretLoaded: Boolean(process.env.CLOUDINARY_API_SECRET)
});

console.log("CLOUDINARY CONFIG CHECK:", {
    cloudNameLoaded: Boolean(process.env.CLOUDINARY_CLOUD_NAME),
    apiKeyLoaded: Boolean(process.env.CLOUDINARY_API_KEY),
    apiKeyLength: process.env.CLOUDINARY_API_KEY?.length,
    apiSecretLoaded: Boolean(process.env.CLOUDINARY_API_SECRET)
});
const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "hostelmart/payment-screenshots",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        resource_type: "image"
    }
});

const uploadPaymentScreenshot = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const allowed = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowed.includes(file.mimetype)) {
            return cb(
                new Error("Only JPG, PNG, and WEBP images are allowed.")
            );
        }

        cb(null, true);
    }
});

module.exports = {
    cloudinary,
    uploadPaymentScreenshot
};