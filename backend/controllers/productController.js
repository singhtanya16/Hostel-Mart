const Product = require("../models/Product");

const { searchProducts } = require("../services/productService");


// SEARCH PRODUCTS ON EXTERNAL PLATFORMS
const searchProductsController = async (req, res) => {
    try {
        const { platform, query } = req.query;

        if (!platform || !query) {
            return res.status(400).json({
                message: "Platform and search query are required."
            });
        }

        const result = await searchProducts(
            platform.toLowerCase(),
            query
        );

        res.status(200).json({
            success: true,
            ...result
        });

    } catch (error) {

        res.status(400).json({
            success: false,
            message: error.message
        });

    }
};


// GET PRODUCTS FROM HOSTELMART DATABASE
const getCatalogueProducts = async (req, res) => {
    try {

        const { search, category } = req.query;

        const filter = {
            inStock: true
        };

        // SEARCH BY PRODUCT NAME OR CATEGORY
        if (search && search.trim()) {

            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchRegex = new RegExp(
                escapedSearch,
                "i"
            );

            filter.$or = [
                { name: searchRegex },
                { category: searchRegex }
            ];
        }

        // FILTER BY CATEGORY
        if (category && category !== "All") {

            const escapedCategory = category.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.category = new RegExp(
                `^${escapedCategory}$`,
                "i"
            );
        }

        const products = await Product.find(filter)
            .sort({ category: 1, name: 1 });

        res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {

        console.error("Catalogue Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch catalogue products.",
            error: error.message
        });

    }
};


module.exports = {
    searchProductsController,
    getCatalogueProducts
};