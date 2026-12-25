const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    createGroup,
    joinGroup,
    getGroup,
    addItemsToGroup,
    removeItemFromGroup,
    updateItemQuantity,
    getGroupSummary,
    selectPlatform,
    getLiveGroups,
    getMyGroups,
    verifyProductDetails ,
    confirmExternalBill,
    confirmExternalOrder
} = require("../controllers/groupController");

console.log("HANDLER CHECK:", {
    protect: typeof protect,
    confirmExternalBill: typeof confirmExternalBill,
    confirmExternalOrder: typeof confirmExternalOrder
});

// CREATE GROUP
router.post("/create", protect, createGroup);

// JOIN GROUP
router.post("/join", protect, joinGroup);

// GET ALL GROUPS OF LOGGED-IN USER
router.get("/my-groups", protect, getMyGroups);

// GET LIVE GROUPS
router.get("/live", protect, getLiveGroups);

// SELECT SHOPPING PLATFORM
router.put("/:groupCode/platform", protect, selectPlatform);

// GROUP CART SUMMARY
router.get("/:groupCode/summary", protect, getGroupSummary);

// ADD ITEMS TO GROUP CART
router.post("/:groupCode/items", protect, addItemsToGroup);

// REMOVE ITEM FROM GROUP CART
router.delete(
    "/:groupCode/items/:itemId",
    protect,
    removeItemFromGroup
);

// UPDATE ITEM QUANTITY
router.put(
    "/:groupCode/items/:itemId",
    protect,
    updateItemQuantity
);

// ORGANISER VERIFIES PRODUCT DETAILS
router.put(
    "/:groupCode/items/:itemId/verify",
    protect,
    verifyProductDetails
);

// ORGANISER CONFIRMS ACTUAL EXTERNAL CART BILL
router.put(
    "/:groupCode/external-bill",
    protect,
    confirmExternalBill
);

// GET GROUP DETAILS
router.get("/:groupCode", protect, getGroup);

// ORGANISER CONFIRMS EXTERNAL ORDER PLACED
router.post(
    "/:groupCode/confirm-order",
    protect,
    confirmExternalOrder
);

module.exports = router;