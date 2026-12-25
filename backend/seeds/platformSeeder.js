const mongoose = require("mongoose");
require("dotenv").config();

const Platform = require("../models/Platform");

const platforms = [
    {
        name: "Blinkit",
        slug: "blinkit",
        website: "https://blinkit.com",
        isActive: true
    },
    {
        name: "Zepto",
        slug: "zepto",
        website: "https://www.zepto.com",
        isActive: true
    },
    {
        name: "Swiggy Instamart",
        slug: "instamart",
        website: "https://www.swiggy.com/instamart",
        isActive: true
    },
    {
        name: "Flipkart Minutes",
        slug: "flipkart-minutes",
        website: "https://www.flipkart.com",
        isActive: true
    }
];

const seedPlatforms = async () => {

    try {

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected!");

        for (const platform of platforms) {

            await Platform.findOneAndUpdate(
                { slug: platform.slug },
                platform,
                {
                    upsert: true,
                    new: true,
                    runValidators: true
                }
            );

        }

        console.log("Four shopping platforms added successfully!");

    } catch (error) {

        console.error("Seeding failed:", error.message);

    } finally {

        await mongoose.disconnect();

    }

};

seedPlatforms();