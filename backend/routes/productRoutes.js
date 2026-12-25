const express = require("express");
const router = express.Router();

const {
    searchProductsController,
    getCatalogueProducts
} = require("../controllers/productController");


// GET HOSTELMART PRODUCT CATALOGUE
router.get("/", getCatalogueProducts);


// SEARCH PRODUCTS ON EXTERNAL PLATFORMS
router.get("/search", searchProductsController);


module.exports = router;