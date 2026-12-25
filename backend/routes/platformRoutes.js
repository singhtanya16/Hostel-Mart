const express = require("express");
const router = express.Router();

const {
    getPlatforms
} = require("../controllers/platformController");

// GET AVAILABLE SHOPPING PLATFORMS
router.get("/", getPlatforms);

module.exports = router;