// =====================================================
// HOSTELMART - EXTERNAL PLATFORM SHOPPING
// =====================================================


// ================= GLOBAL VARIABLES =================

let currentGroup = null;
let availablePlatforms = [];
let selectedPlatform = null;

const activeGroupCode = () =>
    localStorage.getItem("activeGroupCode");


// ================= AUTHENTICATION =================

const token = localStorage.getItem("hostelToken");

const loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser") || "null"
);

if (!token || !loggedInUser) {
    alert("Please login first.");
    window.location.href = "login.html";
}

// ================= ORGANISER CHECK =================

function isOrganiser(group) {

    if (!group || !loggedInUser) {
        return false;
    }

    const organiserId =
        group.createdBy?._id || group.createdBy;

    const userId =
        loggedInUser._id || loggedInUser.id;

    return String(organiserId) === String(userId);
}

// ================= HELPER FUNCTIONS =================

function getUserId() {

    return loggedInUser?._id || loggedInUser?.id || null;

}


function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];

    });

}


function formatPrice(amount) {

    return "₹" + Number(amount || 0).toFixed(2);

}


function isOrganiser(group) {

    return group?.createdBy?.toString() === getUserId();

}


// ================= LOAD PLATFORMS =================

async function loadPlatforms() {

    try {

        const data = await apiRequest("/platforms");

        availablePlatforms = data.platforms || [];

    } catch (error) {

        console.error("Platform loading error:", error);

    }

}


// ================= OPEN SHOPPING PLATFORM =================

function openShoppingPlatform() {

    if (!selectedPlatform) {

        alert("Please select a shopping platform first.");

        return;

    }

    window.open(
        selectedPlatform.website,
        "_blank",
        "noopener,noreferrer"
    );

}


// ================= SEARCH ON PLATFORM =================

function searchOnPlatform() {

    const query = document
        .getElementById("product-search")
        .value.trim();

    if (!query) {

        alert("Please enter a product name.");

        return;

    }

    if (!selectedPlatform) {

        alert("Please select a shopping platform first.");

        return;

    }

    alert(
        "Search for '" + query +
        "' on " + selectedPlatform.name +
        ". Copy the product URL and paste it into HostelMart."
    );

    window.open(
        selectedPlatform.website,
        "_blank",
        "noopener,noreferrer"
    );

}


// ================= CREATE GROUP =================

async function createGroup() {

    try {

        const data = await apiRequest(
            "/groups/create",
            {
                method: "POST"
            }
        );

        const groupCode = data.group.groupCode;

        localStorage.setItem(
            "activeGroupCode",
            groupCode
        );

        alert(
            "Group created successfully!\nGroup Code: " +
            groupCode
        );

        await loadGroup(groupCode);

    } catch (error) {

        alert(error.message);

    }

}

// ================= JOIN GROUP =================

async function joinGroup() {

    const groupCodeInput = document.getElementById("join-group-code");
    const message = document.getElementById("join-group-message");

    const groupCode = groupCodeInput.value.trim().toUpperCase();

    if (!groupCode) {
        message.textContent = "Please enter a group code.";
        message.style.color = "#ff5555";
        return;
    }

    if (!/^HM\d{4}$/.test(groupCode)) {
        message.textContent = "Invalid group code. Example: HM7697";
        message.style.color = "#ff5555";
        return;
    }

    try {

        message.textContent = "Joining group...";
        message.style.color = "#ffffff";

        try {

            await apiRequest("/groups/join", {
                method: "POST",
                body: JSON.stringify({ groupCode })
            });

            message.textContent = "Successfully joined the group!";

        } catch (joinError) {

            // Check whether the user is already a member.
            // A successful group fetch confirms membership.

            await apiRequest(`/groups/${groupCode}`);

            message.textContent = "You are already a member. Loading your group...";

        }

        message.style.color = "#4caf50";

        localStorage.setItem("activeGroupCode", groupCode);

        groupCodeInput.value = "";

        await loadGroup(groupCode);

    } catch (error) {

        message.textContent =
            error.message || "Unable to load or join this group.";

        message.style.color = "#ff5555";

    }
}

// ================= LOAD GROUP =================

async function loadGroup(groupCode) {

    if (!groupCode) {
        groupCode = activeGroupCode();
    }

    if (!groupCode) {
        return;
    }

    try {

        const data = await apiRequest(
            `/groups/${groupCode}`
        );

        currentGroup = data.group;

        if (!currentGroup) {
            throw new Error("Group information not found.");
        }

        localStorage.setItem(
            "activeGroupCode",
            currentGroup.groupCode
        );

        await loadPlatforms();

        displayGroup();

        await loadMemberPaymentSection();

        displayGroupItems();

        updateSelectedPlatform();

        // LOAD EXTERNAL ORDER CONFIRMATION SECTION
        await loadExternalOrderSection();

    } catch (error) {

        console.error("Group loading error:", error);

        alert(error.message);

    }

}

// ================= CONFIRM EXTERNAL ORDER =================

async function confirmExternalOrder() {

    try {

        if (!currentGroup || !currentGroup.groupCode) {
            alert("Please open your group first.");
            return;
        }

        if (!isOrganiser(currentGroup)) {
            alert("Only the organiser can confirm the order.");
            return;
        }

        const externalOrderId = document
            .getElementById("external-order-id")
            .value.trim();

        if (!externalOrderId) {
            alert("Please enter the external order ID.");
            return;
        }

        const confirmButton = document.getElementById(
            "confirm-external-order-btn"
        );

        confirmButton.disabled = true;

        const result = await apiRequest(
            `/groups/${currentGroup.groupCode}/confirm-order`,
            {
                method: "POST",
                body: JSON.stringify({
                    externalOrderId
                })
            }
        );

        document.getElementById(
            "external-order-message"
        ).textContent = result.message;

        alert("External order confirmed successfully!");

        await loadGroup(currentGroup.groupCode);

    } catch (error) {

        console.error("External Order Confirmation Error:", error);

        document.getElementById(
            "external-order-message"
        ).textContent = error.message;

        document.getElementById(
            "confirm-external-order-btn"
        ).disabled = false;

    }

}
// ================= UPDATE SELECTED PLATFORM =================

function updateSelectedPlatform() {

    const platformName = document.getElementById(
        "selected-platform-name"
    );

    const platformMessage = document.getElementById(
        "selected-platform-message"
    );

    const openButton = document.getElementById(
        "open-platform-btn"
    );

    const selected = currentGroup?.selectedPlatform;

    if (!selected) {

        selectedPlatform = null;

        platformName.textContent = "No platform selected";

        platformMessage.textContent =
            "The organiser must select a shopping platform.";

        openButton.disabled = true;

        return;

    }

    const platformId =
        typeof selected === "object"
            ? selected._id
            : selected;

    selectedPlatform = availablePlatforms.find(
        platform => platform._id === platformId
    );

    if (!selectedPlatform && typeof selected === "object") {

        selectedPlatform = selected;

    }

    if (!selectedPlatform) {

        platformName.textContent = "Platform selected";

        platformMessage.textContent =
            "Platform details could not be loaded.";

        openButton.disabled = true;

        return;

    }

    platformName.textContent =
        selectedPlatform.name;

    platformMessage.textContent =
        "All group members must shop using this platform.";

    openButton.disabled = false;

}

// ================= DISPLAY GROUP INFORMATION =================

function displayGroup() {

    const section = document.getElementById("group-details");

    section.style.display = "block";

    document.getElementById("group-code").textContent =
        currentGroup.groupCode;

    const members = currentGroup.members || [];

    const verifiedTotal = members.reduce(
        (total, member) => {

            return total + (member.items || []).reduce(
                (memberTotal, item) => {

                    if (
                        item.priceVerifiedByOrganiser &&
                        item.price !== null &&
                        item.price !== undefined
                    ) {
                        return memberTotal +
                            Number(item.price) *
                            Number(item.quantity);
                    }

                    return memberTotal;
                },
                0
            );

        },
        0
    );

    document.getElementById("group-total").textContent =
        formatPrice(verifiedTotal);


    // GROUP PROGRESS

    const percentage = Math.min(
        (verifiedTotal / 200) * 100,
        100
    );

    document.getElementById(
        "group-progress-fill"
    ).style.width = percentage + "%";


    if (verifiedTotal >= 200) {

        document.getElementById("group-status").textContent =
            "Target reached! Verified product subtotal: " +
            formatPrice(verifiedTotal);

    } else {

        document.getElementById("group-status").textContent =
            "Add " +
            formatPrice(200 - verifiedTotal) +
            " more in verified products to reach the target.";

    }


    // GROUP MEMBERS

    const membersContainer = document.getElementById(
        "group-members"
    );

    membersContainer.innerHTML = "";

    members.forEach(member => {

        const subtotal = (member.items || []).reduce(
            (total, item) => {

                if (
                    item.priceVerifiedByOrganiser &&
                    item.price !== null &&
                    item.price !== undefined
                ) {
                    return total +
                        Number(item.price) *
                        Number(item.quantity);
                }

                return total;

            },
            0
        );

        const card = document.createElement("div");

        card.className = "member-card";

        card.innerHTML = `
            <h4>${escapeHTML(member.name)}</h4>

            <p>
                Verified Contribution:
                <strong>${formatPrice(subtotal)}</strong>
            </p>
        `;

        membersContainer.appendChild(card);

    });


    // ORGANISER PAYMENT SETUP VISIBILITY

    const paymentSetup = document.getElementById(
        "organiser-payment-setup"
    );

    const organiser = isOrganiser(currentGroup);

    paymentSetup.classList.toggle(
        "hidden",
        !organiser
    );


    // LOAD EXISTING PAYMENT DETAILS FOR ORGANISER

    if (organiser) {

        document.getElementById(
            "organiser-upi-id"
        ).value = currentGroup.upiId || "";

        document.getElementById(
            "organiser-account-name"
        ).value = currentGroup.accountHolderName || "";

        const qrPreview = document.getElementById(
            "organiser-qr-preview"
        );

        if (currentGroup.qrCode) {

            qrPreview.src = currentGroup.qrCode.startsWith("http")
                ? currentGroup.qrCode
                : `http://localhost:5000${currentGroup.qrCode}`;

            qrPreview.classList.remove("hidden");

        } else {

            qrPreview.src = "";

            qrPreview.classList.add("hidden");

        }

    }

}

// ================= ADD PRODUCT TO GROUP =================

document.getElementById("add-product-form")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        const message = document.getElementById(
            "product-message"
        );

        const button = document.getElementById(
            "add-product-btn"
        );

        const productUrl = document.getElementById(
            "product-url"
        ).value.trim();

        const quantity = Number(
            document.getElementById("product-quantity").value
        );


        if (!currentGroup) {

            message.textContent =
                "Please create or join a group first.";

            return;

        }

        if (currentGroup.status !== "Open") {

            message.textContent =
                "Products cannot be added while the group has an active payment round or order.";

            return;

        }

        if (!currentGroup.selectedPlatform) {

            message.textContent =
                "Please select a shopping platform first.";

            return;

        }

        if (!productUrl) {

            message.textContent =
                "Please enter the product URL.";

            return;

        }

        if (
            !Number.isSafeInteger(quantity) ||
            quantity < 1
        ) {

            message.textContent =
                "Please enter a valid quantity.";

            return;

        }


        try {

            button.disabled = true;

            button.textContent = "Adding Product...";

            message.textContent = "";


            const data = await apiRequest(
                `/groups/${currentGroup.groupCode}/items`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        productUrl,
                        quantity
                    })
                }
            );


            message.textContent =
                data.message ||
                "Product added successfully!";


            document.getElementById(
                "product-url"
            ).value = "";

            document.getElementById(
                "product-quantity"
            ).value = 1;


            await loadGroup(currentGroup.groupCode);


        } catch (error) {

            message.textContent = error.message;

        } finally {

            button.disabled = false;

            button.textContent = "Add to Group Cart";

        }

    });


// ================= DISPLAY GROUP CART =================

function displayGroupItems() {

    const container = document.getElementById(
        "group-items"
    );

    container.innerHTML = "";

    const members = currentGroup.members || [];

    let verifiedTotal = 0;

    let allItemsVerified = true;

    let itemCount = 0;


    members.forEach(member => {

        (member.items || []).forEach(item => {

            itemCount++;

            const verified =
                item.priceVerifiedByOrganiser === true &&
                item.price !== null &&
                item.price !== undefined;

            if (verified) {

                verifiedTotal +=
                    Number(item.price) *
                    Number(item.quantity);

            } else {

                allItemsVerified = false;

            }


            const card = document.createElement("div");

            card.className = "group-product-card";

            card.innerHTML = `

                <h3>${escapeHTML(item.name)}</h3>

                <p>
                    Added by:
                    ${escapeHTML(member.name)}
                </p>

                <p>
                    Platform:
                    ${escapeHTML(item.platform)}
                </p>

                <p>
                    Quantity:
                    ${Number(item.quantity)}
                </p>

                <p>
                    Price:
                    ${verified
                    ? formatPrice(item.price)
                    : "Awaiting organiser verification"
                }
                </p>

                <p>
                    Status:
                    ${verified
                    ? "Verified"
                    : "Pending Verification"
                }
                </p>

                <a
                    href="${escapeHTML(item.productUrl || "#")}"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    View External Product
                </a>

                <div class="product-actions"></div>

            `;


            const actions = card.querySelector(
                ".product-actions"
            );


            const organiser = isOrganiser(currentGroup);

            const isOwner =
                String(member.userId?._id || member.userId) ===
                String(loggedInUser._id || loggedInUser.id);

            if (organiser && !verified) {

                const verifyButton = document.createElement("button");

                verifyButton.textContent = "Verify Product";

                verifyButton.onclick = () => {
                    verifyProduct(item._id, item.name);
                };

                actions.appendChild(verifyButton);
            }

            // Organiser can remove every product.
            // Members can remove only their own products.

            if (organiser || isOwner) {

                const removeButton = document.createElement("button");

                removeButton.textContent = "Remove Product";

                removeButton.onclick = () => {
                    removeGroupItem(item._id);
                };

                actions.appendChild(removeButton);
            }




            container.appendChild(card);

        });

    });


    if (itemCount === 0) {

        container.innerHTML = `
            <div class="empty-cart">
                <h3>No Group Products Yet</h3>
                <p>Add products from your selected shopping platform.</p>
            </div>
        `;

    }


    document.getElementById(
        "group-cart-total"
    ).textContent = formatPrice(verifiedTotal);


    document.getElementById(
        "cart-verification-status"
    ).textContent = allItemsVerified && itemCount > 0
            ? "All product prices have been verified."
            : "Some product prices are awaiting organiser verification.";


    // CHECKOUT BUTTON

    const checkoutButton = document.getElementById(
        "checkout-btn"
    );

    checkoutButton.disabled =
        currentGroup.status !== "Open" ||
        !allItemsVerified ||
        itemCount === 0 ||
        verifiedTotal < 200;

}


// ================= VERIFY PRODUCT =================

async function verifyProduct(itemId, productName) {

    const price = prompt(
        "Enter the verified price for " + productName + ":"
    );

    if (price === null) {

        return;

    }

    const numericPrice = Number(price);

    if (
        !Number.isFinite(numericPrice) ||
        numericPrice <= 0
    ) {

        alert("Please enter a valid positive price.");

        return;

    }


    try {

        const data = await apiRequest(
            `/groups/${currentGroup.groupCode}/items/${itemId}/verify`,
            {
                method: "PUT",
                body: JSON.stringify({
                    name: productName,
                    price: numericPrice
                })
            }
        );

        alert(
            data.message ||
            "Product verified successfully!"
        );

        await loadGroup(currentGroup.groupCode);

    } catch (error) {

        alert(error.message);

    }

}


// ================= REMOVE GROUP PRODUCT =================

async function removeGroupItem(itemId) {

    if (!confirm("Are you sure you want to remove this product?")) {

        return;

    }

    try {

        const data = await apiRequest(
            `/groups/${currentGroup.groupCode}/items/${itemId}`,
            {
                method: "DELETE"
            }
        );

        alert(data.message || "Product removed successfully!");

        await loadGroup(currentGroup.groupCode);

    } catch (error) {

        alert(error.message);

    }

}


// ================= CHECKOUT =================

function checkout() {

    if (!currentGroup) {

        alert("Please create or join a group first.");

        return;

    }

    if (currentGroup.status !== "Open") {

        alert("This group is not currently available for checkout.");

        return;

    }

    localStorage.setItem(
        "activeGroupCode",
        currentGroup.groupCode
    );

    window.location.href = "checkout.html";

}

// ================= LIVE GROUPS =================

async function loadLiveGroups() {

    const container = document.getElementById("live-groups-container");

    container.innerHTML = `
        <p class="live-groups-message">Loading live groups...</p>
    `;

    try {

        const data = await apiRequest("/groups/live");

        if (!data.groups || data.groups.length === 0) {

            container.innerHTML = `
                <div class="no-live-groups">
                    <h3>No Live Groups Right Now</h3>
                    <p>Be the first to create a shopping group!</p>
                </div>
            `;

            return;
        }

        container.innerHTML = data.groups.map(group => {

            const platformName = group.platform
                ? escapeHTML(group.platform.name)
                : "Platform not selected";

            const createdDate = group.createdAt
                ? new Date(group.createdAt).toLocaleDateString("en-IN")
                : "Unknown";

            return `
                <div class="live-group-card">

                    <div class="live-group-top">
                        <span class="live-status">
                            ● LIVE
                        </span>

                        <span class="live-group-code">
                            ${escapeHTML(group.groupCode)}
                        </span>
                    </div>

                    <h3>${platformName}</h3>

<p class="live-group-college">
    🎓 ${escapeHTML(group.college || "Not specified")}
</p>

<div class="live-group-info">

                        <p>
                            👥 Members:
                            ${Number(group.membersCount) || 0}
                        </p>

                        <p>
                            📅 Created:
                            ${createdDate}
                        </p>

                        <p>
                            Status:
                            ${escapeHTML(group.status)}
                        </p>

                    </div>

                    <button
                        onclick="joinLiveGroup('${escapeHTML(group.groupCode)}')"
                    >
                        Join This Group
                    </button>

                </div>
            `;

        }).join("");

    } catch (error) {

        container.innerHTML = `
            <div class="no-live-groups">
                <p>Unable to load live groups.</p>
                <button onclick="loadLiveGroups()">Try Again</button>
            </div>
        `;

        console.error("Live Groups Error:", error);

    }
}


// JOIN A LIVE GROUP

async function joinLiveGroup(groupCode) {

    const input = document.getElementById("join-group-code");

    input.value = groupCode;

    document.getElementById("group-section")
        .scrollIntoView({ behavior: "smooth" });

    await joinGroup();
}
// ================= INITIALIZE =================

// ================= LOGOUT =================

function logout() {

    localStorage.removeItem("hostelToken");
    localStorage.removeItem("hostelLoggedInUser");
    localStorage.removeItem("activeGroupCode");

    window.location.href = "login.html";
}


// ================= INITIALIZE =================

async function initializeHostelMart() {

    // Display user information and logout button

    const userSection = document.getElementById("user-section");

    if (userSection) {

        let userName = "My Account";

        try {
            const user = JSON.parse(
                localStorage.getItem("hostelLoggedInUser")
            );

            if (user && user.name) {
                userName = user.name;
            }

        } catch (error) {
            console.log("Unable to read user information.");
        }

        userSection.innerHTML = `
            <span class="logged-in-user">${escapeHTML(userName)}</span>

            <button class="logout-btn" onclick="logout()">
                Logout
            </button>
        `;
    }

    await loadPlatforms();

    const groupCode = activeGroupCode();

    if (groupCode) {
        await loadGroup(groupCode);
    }
}

initializeHostelMart();

// ================= SAVE ORGANISER PAYMENT DETAILS =================

async function saveOrganiserPaymentDetails() {

    try {

        if (!currentGroup || !currentGroup.groupCode) {
            alert("Please create or join a group first.");
            return;
        }

        if (!isOrganiser(currentGroup)) {
            alert("Only the organiser can configure payment details.");
            return;
        }

        const upiId = document
            .getElementById("organiser-upi-id")
            .value.trim();

        const accountHolderName = document
            .getElementById("organiser-account-name")
            .value.trim();

        const qrInput = document.getElementById(
            "organiser-qr-upload"
        );

        const qrFile = qrInput.files[0];

        if (!upiId && !qrFile && !currentGroup.qrCode) {
            alert("Please enter a UPI ID or upload a QR code.");
            return;
        }

        const groupCode = currentGroup.groupCode;

        // UPLOAD QR CODE IF SELECTED

        if (qrFile) {

            const formData = new FormData();

            formData.append("qrCode", qrFile);
            formData.append("groupCode", groupCode);

            await apiRequest("/payments/upload-qr", {
                method: "POST",
                body: formData
            });

        }

        // SAVE UPI DETAILS

        const result = await apiRequest(
            `/payments/group/${groupCode}/upi`,
            {
                method: "PUT",
                body: JSON.stringify({
                    upiId,
                    accountHolderName
                })
            }
        );

        document.getElementById(
            "organiser-payment-message"
        ).textContent = result.message;

        alert("Payment details saved successfully!");

        await loadGroup(groupCode);

    } catch (error) {

        console.error("Payment Setup Error:", error);

        document.getElementById(
            "organiser-payment-message"
        ).textContent = error.message;

    }

}
// ================= LOAD MEMBER PAYMENT SECTION =================

async function loadMemberPaymentSection() {

    const section = document.getElementById(
        "member-payment-section"
    );

    const message = document.getElementById(
        "member-payment-message"
    );

    try {

        // SHOW PAYMENT SECTION ONLY DURING PAYMENT ROUND

        if (!currentGroup || currentGroup.status !== "Payment") {

            section.classList.add("hidden");
            return;

        }

        section.classList.remove("hidden");

        document.getElementById(
            "payment-round-status"
        ).textContent =
            "Payment Round " +
            currentGroup.paymentRoundNumber +
            " is active.";

        // FETCH ORGANISER PAYMENT DETAILS AND MEMBER PAYMENT

        const [details, paymentData] = await Promise.all([

            apiRequest(
                `/payments/group/${currentGroup.groupCode}/payment-details`
            ),

            apiRequest(
                `/payments/group/${currentGroup.groupCode}/my-payment`
            )

        ]);

        const payment = paymentData.payment;

        if (!payment) {

            message.textContent =
                "No payment record found for this round.";

            return;

        }

        // DISPLAY PAYMENT AMOUNT

        document.getElementById(
            "member-payment-amount"
        ).textContent = formatPrice(payment.amount);

        // DISPLAY UPI DETAILS

        document.getElementById(
            "member-payment-upi"
        ).textContent =
            details.upiId || "Not provided";

        document.getElementById(
            "member-payment-account-name"
        ).textContent =
            details.accountHolderName || "Not provided";

        // DISPLAY QR CODE

        const qrImage = document.getElementById(
            "member-payment-qr"
        );

        if (details.qrCode) {

            qrImage.src = details.qrCode.startsWith("http")
                ? details.qrCode
                : `http://localhost:5000${details.qrCode}`;

            qrImage.classList.remove("hidden");

        } else {

            qrImage.src = "";
            qrImage.classList.add("hidden");

        }

        // DISPLAY PAYMENT STATUS

        message.textContent =
            "Payment Status: " + payment.status;

        // HIDE SUBMISSION FORM IF PAYMENT IS ALREADY SUBMITTED

        const submitSection = document.getElementById(
            "member-payment-submit"
        );

        submitSection.style.display =
            payment.status === "Pending" ? "block" : "none";

    } catch (error) {

        console.error("Member Payment Loading Error:", error);

        message.textContent = error.message;

    }

}
// ================= SUBMIT MEMBER PAYMENT =================

async function submitMemberPayment() {

    try {

        if (!currentGroup || !currentGroup.groupCode) {
            alert("Please join a group first.");
            return;
        }

        const transactionRef = document
            .getElementById("upi-transaction-ref")
            .value.trim();

        if (!transactionRef) {
            alert("Please enter your UPI transaction reference.");
            return;
        }

        const result = await apiRequest(
            `/payments/group/${currentGroup.groupCode}/submit`,
            {
                method: "POST",
                body: JSON.stringify({
                    upiTransactionRef: transactionRef
                })
            }
        );

        document.getElementById(
            "member-payment-message"
        ).textContent = result.message;

        document.getElementById(
            "upi-transaction-ref"
        ).value = "";

        alert("Payment reference submitted successfully!");

        await loadMemberPaymentSection();

    } catch (error) {

        console.error("Payment Submission Error:", error);

        document.getElementById(
            "member-payment-message"
        ).textContent = error.message;

    }

}
// ================= LOAD EXTERNAL ORDER SECTION =================

async function loadExternalOrderSection() {

    const section = document.getElementById(
        "external-order-section"
    );

    const button = document.getElementById(
        "confirm-external-order-btn"
    );

    const message = document.getElementById(
        "external-order-message"
    );

    try {

        // HIDE FOR NON-ORGANISERS
        if (!currentGroup || !isOrganiser(currentGroup)) {
            section.classList.add("hidden");
            return;
        }

        // SHOW ONLY AFTER PAYMENT ROUND STARTS
        if (
            !["Payment", "OrderPlaced"].includes(currentGroup.status)
        ) {
            section.classList.add("hidden");
            return;
        }

        section.classList.remove("hidden");

        // DISPLAY EXTERNAL BILL
        document.getElementById(
            "external-order-bill"
        ).textContent = formatPrice(
            currentGroup.actualExternalBill || 0
        );

        // DISPLAY SELECTED PLATFORM
        const platform = currentGroup.selectedPlatform;

        document.getElementById(
            "external-order-platform"
        ).textContent =
            platform?.name || "Not selected";

        // ALREADY CONFIRMED
        if (currentGroup.status === "OrderPlaced") {

            document.getElementById(
                "external-order-payment-status"
            ).textContent = "External order successfully confirmed.";

            document.getElementById(
                "external-order-id"
            ).value = currentGroup.externalOrderId || "";

            button.disabled = true;

            button.textContent = "Order Already Confirmed";

            message.textContent =
                "Order ID: " + (currentGroup.externalOrderId || "Not available");

            return;
        }

        // CHECK PAYMENT COMPLETION
        const result = await apiRequest(
            `/payments/group/${currentGroup.groupCode}/completion`
        );

        if (result.allPaymentsVerified) {

            document.getElementById(
                "external-order-payment-status"
            ).textContent =
                "All member payments are verified. You can confirm the external order.";

            button.disabled = false;

        } else {

            document.getElementById(
                "external-order-payment-status"
            ).textContent =
                "Waiting for all member payments to be verified.";

            button.disabled = true;

        }

    } catch (error) {

        console.error(
            "External Order Section Error:",
            error
        );

        button.disabled = true;

        message.textContent = error.message;

    }

}