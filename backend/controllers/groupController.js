const Platform = require("../models/Platform");
const Group = require("../models/Group");
const Payment = require("../models/Payment");
const User = require("../models/user");
const Product = require("../models/Product");
const { extractProductDetails } = require("../services/productService");
const mongoose = require("mongoose");

// INVALIDATE BILL DETAILS WITHOUT DELETING PAYMENT HISTORY
// IMPORTANT: Never reset paymentCycleId here.
const invalidateExternalBill = (group) => {
    group.actualExternalBill = null;
    group.verifiedProductSubtotal = null;
    group.billConfirmedAt = null;
};

// CHECK WHETHER GROUP IS OPEN
const checkGroupIsOpen = (group, res) => {
    if (group.status !== "Open") {
        res.status(400).json({
            message: "This action is only allowed when the group is open."
        });

        return false;
    }

    return true;
};

// CREATE GROUP
const createGroup = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found!"
            });
        }

        let groupCode;
        let existingGroup;

        do {
            groupCode = "HM" + Math.floor(
                1000 + Math.random() * 9000
            );

            existingGroup = await Group.findOne({ groupCode });

        } while (existingGroup);

        const group = await Group.create({
            groupCode,

            college: user.college || "Not specified",

            createdBy: user._id,

            members: [
                {
                    userId: user._id,
                    name: user.name,
                    email: user.email,
                    college: user.college || "",
                    items: []
                }
            ]
        });

        res.status(201).json({
            message: "Group created successfully!",
            group
        });

    } catch (error) {
        console.error("Create Group Error:", error);

        res.status(500).json({
            message: "Failed to create group.",
            error: error.message
        });
    }
};

// JOIN GROUP
const joinGroup = async (req, res) => {
    try {
        const { groupCode } = req.body;

        if (!groupCode) {
            return res.status(400).json({
                message: "Group code is required!"
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        if (group.status !== "Open") {
            return res.status(400).json({
                message: "This group is no longer accepting members!"
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found!"
            });
        }

        const alreadyMember = group.members.some(
            member =>
                member.userId.toString() === user._id.toString()
        );

        if (alreadyMember) {
            return res.status(400).json({
                message: "You are already a member of this group!"
            });
        }

        group.members.push({
            userId: user._id,
            name: user.name,
            email: user.email,
            college: user.college || "",
            items: []
        });

        await group.save();

        res.status(200).json({
            message: "Joined group successfully!",
            group
        });

    } catch (error) {
        console.error("Join Group Error:", error);

        res.status(500).json({
            message: "Failed to join group.",
            error: error.message
        });
    }
};

// GET GROUP DETAILS
const getGroup = async (req, res) => {
    try {
        const { groupCode } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        }).populate("selectedPlatform", "name slug website");

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        const isMember = group.members.some(
            member =>
                member.userId.toString() === req.user.id
        );

        if (!isMember) {
            return res.status(403).json({
                message: "You are not a member of this group!"
            });
        }

        let groupTotal = 0;

        group.members.forEach(member => {
            (member.items || []).forEach(item => {
                if (
                    item.price !== null &&
                    item.price !== undefined &&
                    Number.isFinite(Number(item.price)) &&
                    Number(item.quantity) > 0
                ) {
                    groupTotal +=
                        Number(item.price) * Number(item.quantity);
                }
            });
        });

        res.status(200).json({
            success: true,
            message: "Group details fetched successfully!",
            group,
            groupTotal,
            totalMembers: group.members.length,
            targetReached: groupTotal >= 200
        });

    } catch (error) {
        console.error("Get Group Error:", error);

        res.status(500).json({
            message: "Failed to fetch group details.",
            error: error.message
        });
    }
};

// ADD PRODUCTS TO GROUP CART
const addItemsToGroup = async (req, res) => {
    try {
        const { groupCode } = req.params;
        const { productId, productUrl, quantity } = req.body;

        const numericQuantity = Number(quantity);

        if (
            !Number.isSafeInteger(numericQuantity) ||
            numericQuantity < 1
        ) {
            return res.status(400).json({
                message: "Valid quantity is required."
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        if (!checkGroupIsOpen(group, res)) {
            return;
        }

        if (!group.selectedPlatform) {
            return res.status(400).json({
                message: "Please select a shopping platform first."
            });
        }

        const selectedPlatform = await Platform.findById(
            group.selectedPlatform
        );

        if (!selectedPlatform) {
            return res.status(400).json({
                message: "Selected shopping platform not found."
            });
        }

        const member = group.members.find(
            member =>
                member.userId.toString() === req.user.id
        );

        if (!member) {
            return res.status(403).json({
                message: "You are not a member of this group!"
            });
        }

        let newItem;

        // OPTION 1: EXTERNAL PRODUCT LINK
        if (productUrl) {
            let parsedUrl;

            try {
                parsedUrl = new URL(productUrl);
            } catch {
                return res.status(400).json({
                    message: "Invalid product URL."
                });
            }

            if (parsedUrl.protocol !== "https:") {
                return res.status(400).json({
                    message: "Only HTTPS product links are allowed."
                });
            }

            const hostname = parsedUrl.hostname.toLowerCase();

            const platforms = [
                {
                    domain: "blinkit.com",
                    name: "Blinkit"
                },
                {
                    domain: "zepto.com",
                    name: "Zepto"
                },
                {
                    domain: "swiggy.com",
                    name: "Swiggy Instamart"
                },
                {
                    domain: "flipkart.com",
                    name: "Flipkart Minutes"
                }
            ];

            const matchedPlatform = platforms.find(platform =>
                hostname === platform.domain ||
                hostname.endsWith("." + platform.domain)
            );

            if (!matchedPlatform) {
                return res.status(400).json({
                    message: "Unsupported shopping platform."
                });
            }

            if (matchedPlatform.name !== selectedPlatform.name) {
                return res.status(400).json({
                    message:
                        `This group is shopping through ${selectedPlatform.name}. Please submit a ${selectedPlatform.name} product link.`
                });
            }

            const existingItem = member.items.find(item =>
                item.productUrl === parsedUrl.href
            );

            if (existingItem) {
                existingItem.quantity += numericQuantity;
                newItem = existingItem;

            } else {
                console.log(
                    "ADD ITEMS: Calling product extraction now"
                );

                const productDetails =
                    await extractProductDetails(parsedUrl.href);

                newItem = {
                    name:
                        productDetails.name ||
                        "Product details pending",

                    productUrl: parsedUrl.href,
                    platform: matchedPlatform.name,
                    price: productDetails.price,
                    priceStatus: productDetails.priceStatus,
                    quantity: numericQuantity
                };

                member.items.push(newItem);
            }

        }

        // OPTION 2: CATALOGUE PRODUCT
        else if (productId !== undefined) {
            const numericProductId = Number(productId);

            if (
                !Number.isSafeInteger(numericProductId) ||
                numericProductId <= 0
            ) {
                return res.status(400).json({
                    message: "Valid product ID is required."
                });
            }

            const product = await Product.findOne({
                productId: numericProductId,
                inStock: true
            });

            if (!product) {
                return res.status(404).json({
                    message: "Product not found or out of stock."
                });
            }

            const existingItem = member.items.find(item =>
                Number(item.productId) === product.productId
            );

            if (existingItem) {
                existingItem.quantity += numericQuantity;
                newItem = existingItem;

            } else {
                newItem = {
                    productId: product.productId,
                    name: product.name,
                    price: product.price,
                    quantity: numericQuantity,
                    priceStatus: "Available"
                };

                member.items.push(newItem);
            }

        } else {
            return res.status(400).json({
                message:
                    "Please provide a product link or product ID."
            });
        }

        // INVALIDATE BILL BUT PRESERVE PAYMENT CYCLE
        invalidateExternalBill(group);

        await group.save();

        // PAYMENT HISTORY IS NEVER RESET OR DELETED

        let groupTotal = 0;

        group.members.forEach(member => {
            member.items.forEach(item => {
                if (
                    item.price !== null &&
                    item.price !== undefined &&
                    item.priceVerifiedByOrganiser === true
                ) {
                    groupTotal +=
                        Number(item.price) * Number(item.quantity);
                }
            });
        });

        res.status(200).json({
            success: true,
            message: "Product added successfully!",
            addedProduct: newItem,
            groupTotal,
            targetReached: groupTotal >= 200,
            group
        });

    } catch (error) {
        console.error("Add Product To Group Error:", error);

        res.status(500).json({
            message: "Failed to add product.",
            error: error.message
        });
    }
};

// ORGANISER VERIFIES PRODUCT DETAILS
const verifyProductDetails = async (req, res) => {
    try {
        const { groupCode, itemId } = req.params;
        const { name, price } = req.body;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message:
                    "Only the organiser can verify product details."
            });
        }

        if (!checkGroupIsOpen(group, res)) {
            return;
        }

        if (
            typeof name !== "string" ||
            !name.trim()
        ) {
            return res.status(400).json({
                message: "Valid product name is required."
            });
        }

        if (
            typeof price !== "number" ||
            !Number.isFinite(price) ||
            price <= 0
        ) {
            return res.status(400).json({
                message: "Valid product price is required."
            });
        }

        let selectedItem = null;

        for (const member of group.members) {
            const item = member.items.id(itemId);

            if (item) {
                selectedItem = item;
                break;
            }
        }

        if (!selectedItem) {
            return res.status(404).json({
                message: "Product not found in this group."
            });
        }

        selectedItem.name = name.trim();
        selectedItem.price = price;
        selectedItem.priceStatus = "Available";
        selectedItem.priceVerifiedByOrganiser = true;
        selectedItem.verifiedAt = new Date();

        // INVALIDATE BILL, NOT PAYMENT HISTORY
        invalidateExternalBill(group);

        await group.save();

        let groupTotal = 0;

        group.members.forEach(member => {
            member.items.forEach(item => {
                if (
                    item.price !== null &&
                    item.price !== undefined &&
                    item.priceVerifiedByOrganiser === true
                ) {
                    groupTotal +=
                        Number(item.price) * Number(item.quantity);
                }
            });
        });

        res.status(200).json({
            success: true,
            message: "Product details verified successfully!",
            verifiedProduct: selectedItem,
            groupTotal,
            targetReached: groupTotal >= 200
        });

    } catch (error) {
        console.error("Verify Product Error:", error);

        res.status(500).json({
            message: "Failed to verify product details.",
            error: error.message
        });
    }
};
// REMOVE ITEM FROM GROUP CART
const removeItemFromGroup = async (req, res) => {
    try {
        const { groupCode, itemId } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        if (!checkGroupIsOpen(group, res)) {
            return;
        }

        const isOrganiser =
            group.createdBy.toString() === req.user.id;

        let selectedItem = null;

        for (const member of group.members) {

            const itemIndex = member.items.findIndex(
                item => item._id.toString() === itemId
            );

            if (itemIndex !== -1) {

                const isOwner =
                    member.userId.toString() === req.user.id;

                if (!isOrganiser && !isOwner) {
                    return res.status(403).json({
                        message: "You can only remove your own products."
                    });
                }

                selectedItem = member.items[itemIndex];

                member.items.splice(itemIndex, 1);

                break;
            }
        }

        if (!selectedItem) {
            return res.status(404).json({
                message: "Product not found in this group."
            });
        }

        invalidateExternalBill(group);

        await group.save();

        let groupTotal = 0;

        group.members.forEach(member => {
            member.items.forEach(item => {
                if (
                    item.price !== null &&
                    item.price !== undefined &&
                    item.priceVerifiedByOrganiser === true
                ) {
                    groupTotal +=
                        Number(item.price) * Number(item.quantity);
                }
            });
        });

        return res.status(200).json({
            success: true,
            message: "Product removed successfully!",
            groupTotal,
            targetReached: groupTotal >= 200,
            group
        });

    } catch (error) {
        console.error("Remove Item Error:", error);

        return res.status(500).json({
            message: "Failed to remove product.",
            error: error.message
        });
    }
};
              
// UPDATE ITEM QUANTITY
const updateItemQuantity = async (req, res) => {
    try {
        const { groupCode, itemId } = req.params;
        const { quantity } = req.body;

        if (
            !Number.isSafeInteger(quantity) ||
            quantity < 1
        ) {
            return res.status(400).json({
                message: "Quantity must be a positive integer!"
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        if (!checkGroupIsOpen(group, res)) {
            return;
        }

        const member = group.members.find(
            member =>
                member.userId.toString() === req.user.id
        );

        if (!member) {
            return res.status(403).json({
                message: "You are not a member of this group!"
            });
        }

        const item = member.items.find(
            item => item._id.toString() === itemId
        );

        if (!item) {
            return res.status(404).json({
                message: "Product not found in your cart!"
            });
        }

        item.quantity = quantity;

        // INVALIDATE BILL, PRESERVE PAYMENT CYCLE
        invalidateExternalBill(group);

        await group.save();

        let groupTotal = 0;

        group.members.forEach(member => {
            member.items.forEach(item => {
                if (
                    item.price !== null &&
                    item.price !== undefined &&
                    item.priceVerifiedByOrganiser === true
                ) {
                    groupTotal +=
                        Number(item.price) * Number(item.quantity);
                }
            });
        });

        res.status(200).json({
            success: true,
            message: "Quantity updated successfully!",
            groupTotal,
            targetReached: groupTotal >= 200,
            group
        });

    } catch (error) {
        console.error("Update Quantity Error:", error);

        res.status(500).json({
            message: "Failed to update quantity.",
            error: error.message
        });
    }
};

// GROUP CART SUMMARY
const getGroupSummary = async (req, res) => {
    try {
        const { groupCode } = req.params;

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        const isMember = group.members.some(
            member =>
                member.userId.toString() === req.user.id
        );

        if (!isMember) {
            return res.status(403).json({
                message: "You are not a member of this group!"
            });
        }

        let groupTotal = 0;
        let totalProducts = 0;

        const memberContributions = group.members.map(member => {
            let contribution = 0;
            let itemCount = 0;

            member.items.forEach(item => {
                if (
                    item.price !== null &&
                    item.price !== undefined &&
                    item.priceVerifiedByOrganiser === true
                ) {
                    contribution +=
                        Number(item.price) * Number(item.quantity);
                }

                itemCount += Number(item.quantity);
            });

            groupTotal += contribution;
            totalProducts += itemCount;

            return {
                name: member.name,
                email: member.email,
                contribution,
                totalItems: itemCount
            };
        });

        const target = 200;
        const targetReached = groupTotal >= target;

        const remainingAmount = Math.max(
            0,
            target - groupTotal
        );

        res.status(200).json({
            message: "Group summary fetched successfully!",
            groupCode: group.groupCode,
            totalMembers: group.members.length,
            totalProducts,
            groupTotal,
            target,
            targetReached,
            remainingAmount,
            memberContributions
        });

    } catch (error) {
        console.error("Group Summary Error:", error);

        res.status(500).json({
            message: "Failed to fetch group summary.",
            error: error.message
        });
    }
};

// SELECT SHOPPING PLATFORM
const selectPlatform = async (req, res) => {
    try {
        const { groupCode } = req.params;
        const { platformId } = req.body;

        if (!platformId) {
            return res.status(400).json({
                message: "Platform ID is required!"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(platformId)) {
            return res.status(400).json({
                message: "Invalid platform ID!"
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                message: "Group not found!"
            });
        }

        const member = group.members.find(
            member =>
                member.userId.toString() === req.user.id
        );

        if (!member) {
            return res.status(403).json({
                message: "You are not a member of this group!"
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message:
                    "Only the group organiser can select the platform!"
            });
        }

        if (!checkGroupIsOpen(group, res)) {
            return;
        }

        const hasProducts = group.members.some(
            member => member.items.length > 0
        );

        if (hasProducts) {
            return res.status(400).json({
                message:
                    "Shopping platform cannot be changed after products have been added."
            });
        }

        const platform = await Platform.findOne({
            _id: platformId,
            isActive: true
        });

        if (!platform) {
            return res.status(404).json({
                message: "Invalid or inactive shopping platform!"
            });
        }

        group.selectedPlatform = platform._id;

        await group.save();

        res.status(200).json({
            message: "Shopping platform selected successfully!",
            selectedPlatform: {
                id: platform._id,
                name: platform.name,
                slug: platform.slug,
                website: platform.website
            },
            groupCode: group.groupCode
        });

    } catch (error) {
        console.error("Select Platform Error:", error);

        res.status(500).json({
            message: "Failed to select shopping platform.",
            error: error.message
        });
    }
};

// GET ALL GROUPS OF LOGGED-IN USER
const getMyGroups = async (req, res) => {

    try {

        const userId = req.user.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "User ID missing from authentication token."
            });
        }

        const groups = await Group.find({
            members: {
                $elemMatch: {
                    userId: new mongoose.Types.ObjectId(userId)
                }
            }
        })
        .populate("selectedPlatform", "name slug website")
        .sort({ updatedAt: -1 });

        return res.status(200).json({
            success: true,
            count: groups.length,
            groups
        });

    } catch (error) {

        console.error("Get My Groups Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch your groups.",
            error: error.message
        });

    }
};

// GET ALL LIVE GROUPS
const getLiveGroups = async (req, res) => {
    try {
        const groups = await Group.find({
            status: "Open",
            selectedPlatform: { $ne: null }
        })
            .populate("selectedPlatform", "name slug website")
            .select("groupCode college selectedPlatform members createdAt status");

        const liveGroups = groups.map(group => ({
            groupCode: group.groupCode,
            college: group.college || "Not specified",
            platform: group.selectedPlatform,
            membersCount: group.members.length,
            createdAt: group.createdAt,
            status: group.status
        }));


        res.status(200).json({
            success: true,
            count: liveGroups.length,
            groups: liveGroups
        });

    } catch (error) {
        console.error("Get Live Groups Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch live groups.",
            error: error.message
        });
    }
};

// ORGANISER CONFIRMS ACTUAL EXTERNAL CART BILL
const confirmExternalBill = async (req, res) => {
    try {
        const { groupCode } = req.params;
        const { actualExternalBill } = req.body;

        if (
            actualExternalBill === undefined ||
            actualExternalBill === null ||
            actualExternalBill === "" ||
            !Number.isFinite(Number(actualExternalBill)) ||
            Number(actualExternalBill) < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid external bill amount."
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                success: false,
                message: "Group not found."
            });
        }

        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message:
                    "Only the organiser can confirm the external bill."
            });
        }

        if (group.status !== "Open") {
            return res.status(400).json({
                success: false,
                message:
                    "External bill can only be confirmed before the payment round."
            });
        }

        const allItems = group.members.flatMap(
            member => member.items || []
        );

        if (allItems.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Add products before confirming the bill."
            });
        }

        const invalidItem = allItems.some(item =>
            item.price === null ||
            item.price === undefined ||
            !Number.isFinite(Number(item.price)) ||
            Number(item.price) <= 0 ||
            item.priceVerifiedByOrganiser !== true
        );

        if (invalidItem) {
            return res.status(400).json({
                success: false,
                message:
                    "Organiser must verify every product price first."
            });
        }

        const verifiedProductSubtotal = allItems.reduce(
            (total, item) =>
                total + Number(item.price) * Number(item.quantity),
            0
        );

        const billAmount = Number(actualExternalBill);

        // BILL MUST NOT BE LESS THAN PRODUCT SUBTOTAL
        if (
            Math.round(billAmount * 100) <
            Math.round(verifiedProductSubtotal * 100)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "External bill cannot be lower than the verified product subtotal."
            });
        }

        group.actualExternalBill = billAmount;
        group.verifiedProductSubtotal = verifiedProductSubtotal;
        group.billConfirmedAt = new Date();

        // CREATE CYCLE ONLY IF THERE IS NO ACTIVE CYCLE
        // PRESERVE EXISTING CYCLE FOR THE SAME ORDER
        if (!group.paymentCycleId) {
            group.paymentCycleId = new mongoose.Types.ObjectId();
        }

        await group.save();

        res.status(200).json({
            success: true,
            message: "External bill confirmed successfully.",
            actualExternalBill: group.actualExternalBill,
            verifiedProductSubtotal:
                group.verifiedProductSubtotal,
            additionalCharges: Number(
                (
                    group.actualExternalBill -
                    verifiedProductSubtotal
                ).toFixed(2)
            ),
            paymentCycleId: group.paymentCycleId,
            billConfirmedAt: group.billConfirmedAt
        });

    } catch (error) {
        console.error("Confirm External Bill Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to confirm external bill.",
            error: error.message
        });
    }
};

// ================= CONFIRM EXTERNAL ORDER =================

const confirmExternalOrder = async (req, res) => {
    try {
        const { groupCode } = req.params;
        const { externalOrderId } = req.body;

        if (!externalOrderId || !externalOrderId.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter the external order ID."
            });
        }

        const group = await Group.findOne({
            groupCode: groupCode.toUpperCase()
        });

        if (!group) {
            return res.status(404).json({
                success: false,
                message: "Group not found."
            });
        }

        // ORGANISER ONLY
        if (group.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: "Only the organiser can confirm the order."
            });
        }

        // PAYMENT ROUND MUST BE ACTIVE
        if (group.status !== "Payment") {
            return res.status(400).json({
                success: false,
                message: "Group is not in the payment stage."
            });
        }

        // CHECK PAYMENT RECORDS FOR CURRENT ROUND
        const payments = await Payment.find({
            group: group._id,
            paymentRoundNumber: group.paymentRoundNumber
        });

        const allPaymentsSettled =
            payments.length > 0 &&
            payments.every(payment =>
                ["Verified", "Settled"].includes(payment.status)
            );

        if (!allPaymentsSettled) {
            return res.status(400).json({
                success: false,
                message: "All member payments must be verified before confirming the order."
            });
        }

        // CHECK EXTERNAL BILL
        if (
            group.actualExternalBill === null ||
            !group.billConfirmedAt
        ) {
            return res.status(400).json({
                success: false,
                message: "External bill has not been confirmed."
            });
        }

        // SAVE ORDER DETAILS
        group.externalOrderId = externalOrderId.trim();
        group.externalOrderPlacedAt = new Date();
        group.externalOrderConfirmedBy = req.user.id;
        group.status = "OrderPlaced";

        await group.save();

        return res.status(200).json({
            success: true,
            message: "External order confirmed successfully!",
            externalOrderId: group.externalOrderId,
            externalOrderPlacedAt: group.externalOrderPlacedAt,
            status: group.status
        });

    } catch (error) {
        console.error("Confirm External Order Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to confirm external order.",
            error: error.message
        });
    }
};

// EXPORT CONTROLLER
module.exports = {
    createGroup,
    joinGroup,
    getLiveGroups,
    getGroup,
    selectPlatform,
    addItemsToGroup,
    removeItemFromGroup,
    updateItemQuantity,
    getGroupSummary,
    getMyGroups,
    verifyProductDetails,
    confirmExternalBill,
    confirmExternalOrder
};