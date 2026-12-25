// ==========================================
// HOSTELMART GROUP CHECKOUT
// ==========================================

let currentGroup = null;
let selectedPlatform = null;
let currentGroupCode = localStorage.getItem("activeGroupCode");

let loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser") || "{}"
);

const userId = String(
    loggedInUser._id ||
    loggedInUser.id ||
    loggedInUser.userId ||
    ""
);


// ==========================================
// AUTHENTICATION
// ==========================================

if (!localStorage.getItem("hostelToken")) {
    window.location.href = "login.html";
}

if (!currentGroupCode) {
    alert("No active group found. Please create or join a group.");
    window.location.href = "index.html";
}


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function isOrganiser() {

    if (!currentGroup) {
        return false;
    }

    const organiserId = String(
        currentGroup.createdBy?._id ||
        currentGroup.createdBy ||
        ""
    );

    return organiserId === userId;
}


function formatPrice(amount) {

    return "₹" + Number(amount || 0).toFixed(2);

}


function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


function showMessage(elementId, message, success = false) {

    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;

    element.className = success
        ? "message success"
        : "message";

}


function getVerifiedItems() {

    if (!currentGroup) return [];

    const items = [];

    currentGroup.members.forEach(member => {

        (member.items || []).forEach(item => {

            if (
                item.priceVerifiedByOrganiser === true &&
                item.priceStatus === "Available" &&
                Number(item.price) > 0
            ) {

                items.push({
                    ...item,
                    memberName: member.name
                });

            }

        });

    });

    return items;

}


function calculateProductSubtotal() {

    return getVerifiedItems().reduce((total, item) => {

        return total + (
            Number(item.price) * Number(item.quantity || 1)
        );

    }, 0);

}


function calculateMemberContributions() {

    if (!currentGroup) return [];

    return currentGroup.members.map(member => {

        const verifiedItems = (member.items || []).filter(item => {

            return (
                item.priceVerifiedByOrganiser === true &&
                item.priceStatus === "Available" &&
                Number(item.price) > 0
            );

        });

        const contribution = verifiedItems.reduce((total, item) => {

            return total + (
                Number(item.price) * Number(item.quantity || 1)
            );

        }, 0);

        return {
            name: member.name,
            contribution,
            totalItems: verifiedItems.reduce(
                (total, item) => total + Number(item.quantity || 1),
                0
            )
        };

    });

}


function getPlatformWebsite() {

    if (!selectedPlatform) return "";

    return selectedPlatform.website || "";

}


// ==========================================
// LOAD GROUP
// ==========================================

async function loadCheckout() {

    try {

        const data = await apiRequest(
            `/groups/${encodeURIComponent(currentGroupCode)}`
        );

        currentGroup = data.group;

        if (!currentGroup) {

            throw new Error("Group information not found.");

        }

        await loadPlatformInformation();

        displayGroupInformation();

        displayProducts();

        displayMemberContributions();

        displayCheckoutStatus();

        configureOrganiserSections();

        await loadPaymentInformation();

    } catch (error) {

        console.error("Checkout loading error:", error);

        alert(error.message || "Unable to load group checkout.");

    }

}


// ==========================================
// LOAD PLATFORM INFORMATION
// ==========================================

async function loadPlatformInformation() {

    const platform = currentGroup.selectedPlatform;

    if (platform && typeof platform === "object") {

        selectedPlatform = platform;

    } else if (platform) {

        const data = await apiRequest("/platforms");

        const platforms = data.platforms || [];

        selectedPlatform = platforms.find(item => {

            return String(item._id) === String(platform);

        }) || null;

    }

}


// ==========================================
// DISPLAY GROUP INFORMATION
// ==========================================

function displayGroupInformation() {

    document.getElementById(
        "checkout-group-code"
    ).textContent = currentGroup.groupCode;

    document.getElementById(
        "checkout-platform"
    ).textContent = selectedPlatform
        ? selectedPlatform.name
        : "Not selected";

    document.getElementById(
        "checkout-group-status"
    ).textContent = currentGroup.status;

    document.getElementById(
        "checkout-member-count"
    ).textContent = currentGroup.members.length;

}


// ==========================================
// DISPLAY VERIFIED PRODUCTS
// ==========================================

function displayProducts() {

    const container = document.getElementById(
        "checkout-products"
    );

    const verifiedItems = getVerifiedItems();

    const allItems = [];

    currentGroup.members.forEach(member => {

        (member.items || []).forEach(item => {

            allItems.push({
                ...item,
                memberName: member.name
            });

        });

    });

    if (allItems.length === 0) {

        container.innerHTML = `
            <p>No products have been added to this group.</p>
        `;

        return;

    }

    container.innerHTML = allItems.map(item => {

        const verified =
            item.priceVerifiedByOrganiser === true &&
            item.priceStatus === "Available" &&
            Number(item.price) > 0;

        const quantity = Number(item.quantity || 1);

        const itemTotal = verified
            ? Number(item.price) * quantity
            : 0;

        return `

            <div class="product-card">

                <h3>${escapeHTML(item.name)}</h3>

                <p>
                    Added by:
                    ${escapeHTML(item.memberName)}
                </p>

                <p>
                    Quantity:
                    ${quantity}
                </p>

                <p>
                    Price:
                    ${
                        verified
                            ? formatPrice(item.price)
                            : "Pending verification"
                    }
                </p>

                <p>
                    Status:
                    ${
                        verified
                            ? "Verified"
                            : "Not verified"
                    }
                </p>

                ${
                    verified
                        ? `<strong>Subtotal: ${formatPrice(itemTotal)}</strong>`
                        : ""
                }

            </div>

        `;

    }).join("");


    const subtotal = calculateProductSubtotal();

    document.getElementById(
        "checkout-subtotal"
    ).textContent = formatPrice(subtotal);


    const unverifiedCount = allItems.length - verifiedItems.length;

    if (unverifiedCount > 0) {

        showMessage(
            "checkout-verification-status",
            `${unverifiedCount} product(s) still need organiser verification.`
        );

    } else {

        showMessage(
            "checkout-verification-status",
            "All products have been verified.",
            true
        );

    }

}


// ==========================================
// DISPLAY MEMBER CONTRIBUTIONS
// ==========================================

function displayMemberContributions() {

    const container = document.getElementById(
        "checkout-contributions"
    );

    const contributions = calculateMemberContributions();

    container.innerHTML = contributions.map(member => {

        return `

            <div class="member-card">

                <h3>${escapeHTML(member.name)}</h3>

                <p>
                    Verified items:
                    ${member.totalItems}
                </p>

                <p>
                    Product subtotal:
                    <strong>
                        ${formatPrice(member.contribution)}
                    </strong>
                </p>

            </div>

        `;

    }).join("");

}


// ==========================================
// CHECKOUT STATUS
// ==========================================

function displayCheckoutStatus() {

    const subtotal = calculateProductSubtotal();

    const targetReached = subtotal >= 200;

    const allItems = [];

    currentGroup.members.forEach(member => {

        (member.items || []).forEach(item => {

            allItems.push(item);

        });

    });

    const allVerified = (
        allItems.length > 0 &&
        allItems.every(item => {

            return (
                item.priceVerifiedByOrganiser === true &&
                item.priceStatus === "Available" &&
                Number(item.price) > 0
            );

        })
    );

    if (!targetReached) {

        showMessage(
            "checkout-verification-status",
            `Group needs ${formatPrice(200 - subtotal)} more in verified products to reach the ₹200 target.`
        );

    } else if (!allVerified) {

        showMessage(
            "checkout-verification-status",
            "The ₹200 target is reached, but some products still need verification."
        );

    } else {

        showMessage(
            "checkout-verification-status",
            "₹200 target reached. All products are verified.",
            true
        );

    }

}


// ==========================================
// ORGANISER-ONLY SECTIONS
// ==========================================

function configureOrganiserSections() {

    const organiser = isOrganiser();

    document.getElementById(
        "external-bill-section"
    ).classList.toggle("hidden", !organiser);

    document.getElementById(
        "upi-setup-section"
    ).classList.toggle("hidden", !organiser);

    document.getElementById(
        "start-payment-section"
    ).classList.toggle("hidden", !organiser);


    if (organiser) {

        if (currentGroup.actualExternalBill) {

            document.getElementById(
                "actual-external-bill"
            ).value = currentGroup.actualExternalBill;

            showMessage(
                "bill-message",
                `Previously confirmed bill: ${formatPrice(currentGroup.actualExternalBill)}`,
                true
            );

        }

        if (currentGroup.upiId) {

            document.getElementById(
                "group-upi-id"
            ).value = currentGroup.upiId;

        }

        if (currentGroup.accountHolderName) {

            document.getElementById(
                "account-holder"
            ).value = currentGroup.accountHolderName;

        }

        if (currentGroup.qrCode) {

            displayQrCode(currentGroup.qrCode);

        }

    }

}


// ==========================================
// OPEN SELECTED SHOPPING PLATFORM
// ==========================================

function openCheckoutPlatform() {

    const website = getPlatformWebsite();

    if (!website) {

        alert("No shopping platform has been selected.");
        return;

    }

    window.open(website, "_blank", "noopener,noreferrer");

}


// ==========================================
// CONFIRM ACTUAL EXTERNAL BILL
// ==========================================

document.getElementById(
    "external-bill-form"
).addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!isOrganiser()) {

        showMessage(
            "bill-message",
            "Only the group organiser can confirm the bill."
        );

        return;

    }

    const actualExternalBill = Number(
        document.getElementById("actual-external-bill").value
    );

    const subtotal = calculateProductSubtotal();

    if (!Number.isFinite(actualExternalBill) || actualExternalBill <= 0) {

        showMessage(
            "bill-message",
            "Enter a valid external bill amount."
        );

        return;

    }

    if (subtotal < 200) {

        showMessage(
            "bill-message",
            "The verified product subtotal must reach ₹200."
        );

        return;

    }

    if (actualExternalBill < subtotal) {

        showMessage(
            "bill-message",
            "Actual external bill cannot be less than the verified product subtotal."
        );

        return;

    }

    const allItems = currentGroup.members.flatMap(
        member => member.items || []
    );

    const allVerified = (
        allItems.length > 0 &&
        allItems.every(item => {

            return (
                item.priceVerifiedByOrganiser === true &&
                item.priceStatus === "Available" &&
                Number(item.price) > 0
            );

        })
    );

    if (!allVerified) {

        showMessage(
            "bill-message",
            "Verify every product before confirming the external bill."
        );

        return;

    }

    const button = document.getElementById("confirm-bill-btn");

    button.disabled = true;

    try {

        const data = await apiRequest(
            `/groups/${encodeURIComponent(currentGroupCode)}/external-bill`,
            {
                method: "PUT",
                body: JSON.stringify({
                    actualExternalBill
                })
            }
        );

        showMessage(
            "bill-message",
            `${data.message} Additional charges: ${formatPrice(data.additionalCharges)}. Payment cycle: ${data.paymentCycleId}`,
            true
        );

        await loadCheckout();

    } catch (error) {

        showMessage(
            "bill-message",
            error.message
        );

    } finally {

        button.disabled = false;

    }

});


// ==========================================
// QR CODE PREVIEW
// ==========================================

document.getElementById(
    "upi-qr"
).addEventListener("change", function () {

    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        showMessage(
            "qr-message",
            "Please select an image file."
        );

        this.value = "";

        return;

    }

    const preview = document.getElementById("qr-preview");

    preview.src = URL.createObjectURL(file);

    preview.style.display = "block";

});


// ==========================================
// DISPLAY EXISTING QR CODE
// ==========================================

function displayQrCode(qrCode) {

    if (!qrCode) return;

    const preview = document.getElementById("qr-preview");

    const serverOrigin = API_BASE_URL.replace(/\/api\/?$/, "");

    preview.src = qrCode.startsWith("http")
        ? qrCode
        : `${serverOrigin}${qrCode.startsWith("/") ? "" : "/"}${qrCode}`;

    preview.style.display = "block";

}


// ==========================================
// UPLOAD GROUP QR CODE
// ==========================================

document.getElementById(
    "qr-upload-form"
).addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!isOrganiser()) {

        showMessage(
            "qr-message",
            "Only the organiser can upload the QR code."
        );

        return;

    }

    const file = document.getElementById("upi-qr").files[0];

    if (!file) {

        showMessage(
            "qr-message",
            "Please select a QR code image."
        );

        return;

    }

    const formData = new FormData();

    formData.append("groupCode", currentGroupCode);

    formData.append("qrCode", file);

    const button = document.getElementById("upload-qr-btn");

    button.disabled = true;

    try {

        const data = await apiRequest(
            "/payments/upload-qr",
            {
                method: "POST",
                body: formData
            }
        );

        showMessage(
            "qr-message",
            data.message,
            true
        );

        if (data.qrCode) {

            displayQrCode(data.qrCode);

        }

        await loadCheckout();

    } catch (error) {

        showMessage(
            "qr-message",
            error.message
        );

    } finally {

        button.disabled = false;

    }

});


// ==========================================
// SAVE GROUP UPI DETAILS
// ==========================================

document.getElementById(
    "upi-details-form"
).addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!isOrganiser()) {

        showMessage(
            "upi-message",
            "Only the organiser can save UPI details."
        );

        return;

    }

    const upiId = document.getElementById(
        "group-upi-id"
    ).value.trim();

    const accountHolderName = document.getElementById(
        "account-holder"
    ).value.trim();

    if (!upiId || !accountHolderName) {

        showMessage(
            "upi-message",
            "Enter both UPI ID and account holder name."
        );

        return;

    }

    if (!currentGroup.qrCode) {

        showMessage(
            "upi-message",
            "Upload the UPI QR code before saving UPI details."
        );

        return;

    }

    const button = document.getElementById("save-upi-btn");

    button.disabled = true;

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(currentGroupCode)}/upi`,
            {
                method: "PUT",
                body: JSON.stringify({
                    upiId,
                    accountHolderName
                })
            }
        );

        showMessage(
            "upi-message",
            data.message,
            true
        );

        await loadCheckout();

    } catch (error) {

        showMessage(
            "upi-message",
            error.message
        );

    } finally {

        button.disabled = false;

    }

});


// ==========================================
// START PAYMENT ROUND
// ==========================================

async function startPaymentRound() {

    if (!isOrganiser()) {

        alert("Only the organiser can start the payment round.");

        return;

    }

    if (!currentGroup.actualExternalBill) {

        alert("Confirm the actual external bill first.");

        return;

    }

    if (!currentGroup.paymentsEnabled) {

        alert("Upload the QR code and save UPI details first.");

        return;

    }

    if (!confirm(
        "Start the 5-minute payment round for this group?"
    )) {

        return;

    }

    const button = document.getElementById("start-payment-btn");

    button.disabled = true;

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(currentGroupCode)}/start`,
            {
                method: "POST"
            }
        );

        const startedAt = data.paymentRoundStartedAt
            ? new Date(data.paymentRoundStartedAt).toLocaleString()
            : "Started";

        const deadline = data.paymentDeadline
            ? new Date(data.paymentDeadline).toLocaleString()
            : "5 minutes after starting";

        document.getElementById(
            "payment-round-result"
        ).innerHTML = `

            <div class="payment-details">

                <h3>Payment Round Started Successfully!</h3>

                <p>
                    Round Number:
                    ${escapeHTML(data.paymentRoundNumber)}
                </p>

                <p>
                    Actual External Bill:
                    ${formatPrice(data.actualExternalBill)}
                </p>

                <p>
                    Verified Product Subtotal:
                    ${formatPrice(data.verifiedProductSubtotal)}
                </p>

                <p>
                    Additional Charges:
                    ${formatPrice(data.additionalCharges)}
                </p>

                <p>
                    Members Required to Pay:
                    ${escapeHTML(data.membersRequiredToPay)}
                </p>

                <p>
                    Started At:
                    ${escapeHTML(startedAt)}
                </p>

                <p>
                    Payment Deadline:
                    ${escapeHTML(deadline)}
                </p>

            </div>

        `;

        await loadCheckout();

    } catch (error) {

        showMessage(
            "payment-round-result",
            error.message
        );

    } finally {

        button.disabled = false;

    }

}


// ==========================================
// LOAD PAYMENT INFORMATION
// ==========================================

async function loadPaymentInformation() {

    const container = document.getElementById(
        "member-payment-details"
    );

    if (
        !currentGroup.paymentsEnabled &&
        currentGroup.status !== "Payment"
    ) {

        container.innerHTML = `
            <p>
                The organiser has not enabled group payments yet.
            </p>
        `;

        return;

    }

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(currentGroupCode)}/payment-details`
        );

        const serverOrigin = API_BASE_URL.replace(/\/api\/?$/, "");

        const qrUrl = data.qrCode
            ? (
                data.qrCode.startsWith("http")
                    ? data.qrCode
                    : `${serverOrigin}${data.qrCode.startsWith("/") ? "" : "/"}${data.qrCode}`
            )
            : "";

        container.innerHTML = `

            <div class="payment-details">

                <h3>Group UPI Details</h3>

                <p>
                    UPI ID:
                    <strong>${escapeHTML(data.upiId || "Not available")}</strong>
                </p>

                <p>
                    Account Holder:
                    <strong>${escapeHTML(data.accountHolderName || "Not available")}</strong>
                </p>

                ${
                    qrUrl
                        ? `
                            <p style="margin-top:15px;">
                                Scan this QR code to pay:
                            </p>

                            <img
                                src="${escapeHTML(qrUrl)}"
                                alt="Group UPI QR Code"
                                style="max-width:220px; margin-top:15px; border-radius:8px;"
                            >
                        `
                        : "<p>QR code not available.</p>"
                }

            </div>

        `;

    } catch (error) {

        container.innerHTML = `
            <p class="message">
                ${escapeHTML(error.message)}
            </p>
        `;

    }

}


// ==========================================
// INITIALIZE CHECKOUT
// ==========================================

loadCheckout();