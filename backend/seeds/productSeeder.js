const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("../models/Product");

const catalogue = {

    "Groceries": [
        ["Amul Milk", 30], ["Toned Milk", 27],
        ["Full Cream Milk", 35], ["Curd", 35],
        ["Buttermilk", 15], ["Paneer", 90],
        ["Butter", 58], ["Cheese Slices", 75],
        ["Bread", 40], ["Brown Bread", 50],
        ["Atta", 55], ["Besan", 65],
        ["Rice", 70], ["Poha", 35],
        ["Suji", 40], ["Oats", 95],
        ["Cornflakes", 110], ["Dalia", 45],
        ["Moong Dal", 85], ["Masoor Dal", 90]
    ],

    "Snacks & Beverages": [
        ["Maggi Noodles", 14], ["Yippee Noodles", 15],
        ["Cup Noodles", 45], ["Pasta", 55],
        ["Macaroni", 50], ["Dairy Milk Chocolate", 40],
        ["Chocolate Wafer", 20], ["Oreo Biscuits", 30],
        ["Marie Biscuits", 25], ["Digestive Biscuits", 40],
        ["Lays Potato Chips", 20], ["Kurkure", 20],
        ["Namkeen", 35], ["Popcorn", 35],
        ["Peanut Butter", 120], ["Tea Bags", 75],
        ["Instant Coffee", 110], ["Cold Coffee", 35],
        ["Fruit Juice", 30], ["Electrolyte Drink", 25]
    ],

    "Personal Care": [
        ["Dove Shampoo", 120], ["Anti-Dandruff Shampoo", 110],
        ["Conditioner", 125], ["Hair Oil", 75],
        ["Hair Serum", 150], ["Face Wash", 99],
        ["Face Moisturiser", 140], ["Sunscreen", 220],
        ["Lip Balm", 55], ["Body Lotion", 130],
        ["Bathing Soap", 35], ["Body Wash", 120],
        ["Hand Wash", 75], ["Toothpaste", 65],
        ["Toothbrush", 30], ["Mouthwash", 110],
        ["Dental Floss", 80], ["Deodorant", 160],
        ["Sanitary Pads", 45], ["Cotton Buds", 35]
    ],

    "Stationery": [
        ["Classmate Notebook", 50], ["Long Notebook", 65],
        ["Pocket Notebook", 25], ["Register", 90],
        ["Practical File", 45], ["A4 Sheets", 60],
        ["Sticky Notes", 45], ["Index Cards", 35],
        ["Blue Ball Pen", 10], ["Black Ball Pen", 10],
        ["Gel Pen", 15], ["Pencil", 8],
        ["Eraser", 5], ["Sharpener", 8],
        ["Highlighter", 25], ["Permanent Marker", 30],
        ["Whiteboard Marker", 25], ["Geometry Box", 95],
        ["Stapler", 55], ["Paper Clips", 20]
    ],

    "Household Essentials": [
        ["Water Bottle", 150], ["Storage Box", 100],
        ["Laundry Detergent", 120], ["Detergent Powder", 55],
        ["Fabric Conditioner", 110], ["Dishwashing Liquid", 65],
        ["Scrub Pad", 15], ["Toilet Cleaner", 95],
        ["Floor Cleaner", 110], ["Room Freshener", 120],
        ["Garbage Bags", 45], ["Tissues", 40],
        ["Toilet Paper", 35], ["Cleaning Cloth", 30],
        ["Bucket", 160], ["Mug", 45],
        ["Hanger", 20], ["Clothes Clips", 25],
        ["Shoe Polish", 55], ["Mosquito Repellent", 90]
    ]

};

const packSizes = [
    { label: "Single", multiplier: 1 },
    { label: "Pack of 2", multiplier: 1.9 },
    { label: "Pack of 3", multiplier: 2.7 },
    { label: "Pack of 5", multiplier: 4.3 },
    { label: "Value Pack", multiplier: 5 }
];

const products = [];

let productId = 1001;

for (const [category, items] of Object.entries(catalogue)) {

    for (const [name, basePrice] of items) {

        for (const pack of packSizes) {

            const price = Math.max(
                5,
                Math.round((basePrice * pack.multiplier) / 5) * 5
            );

            products.push({
                productId: productId++,
                name: `${name} - ${pack.label}`,
                price,
                category,
                image: `https://placehold.co/400x400?text=${encodeURIComponent(name)}`,
                inStock: true
            });

        }
    }
}

const seedProducts = async () => {

    try {

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from .env");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected!");

        const operations = products.map(product => ({
            updateOne: {
                filter: { productId: product.productId },
                update: { $set: product },
                upsert: true
            }
        }));

        const result = await Product.bulkWrite(operations);

        console.log("Catalogue seeding completed!");
        console.log("Total products:", products.length);
        console.log("Inserted:", result.upsertedCount);
        console.log("Updated:", result.modifiedCount);

    } catch (error) {

        console.error("Product Seeding Failed:", error.message);
        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

};

seedProducts();