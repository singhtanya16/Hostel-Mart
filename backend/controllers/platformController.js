const Platform = require("../models/Platform");

// GET ALL ACTIVE PLATFORMS

const getPlatforms = async (req, res) => {

    try {

        const platforms = await Platform.find({
            isActive: true
        }).select("name slug website");

        res.status(200).json({
            success: true,
            count: platforms.length,
            platforms
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Unable to fetch shopping platforms.",
            error: error.message
        });

    }

};

module.exports = {
    getPlatforms
};