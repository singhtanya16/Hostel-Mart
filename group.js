console.log("HOSTELMART GROUP.JS LOADED");
console.log("GROUP.JS LOADED SUCCESSFULLY");
// ==================================
// AUTHENTICATION CHECK
// ==================================

const loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser")
);


const authToken = localStorage.getItem("hostelToken");

if (!loggedInUser || !authToken) {
    alert("Please login first!");
    window.location.href = "login.html";
}


// ==================================
// GET GROUP CODE FROM URL
// ==================================

const params = new URLSearchParams(window.location.search);
const groupCode = params.get("code");
console.log("CURRENT GROUP CODE:", groupCode);
console.log("CURRENT PAGE URL:", window.location.href);

const groupCodeElement = document.getElementById("group-code");
const summaryContainer = document.getElementById("group-summary-container");
const membersContainer = document.getElementById("members-container");
const cartContainer = document.getElementById("cart-container");
const platformContainer = document.getElementById("platform-container");
const paymentContainer = document.getElementById("payment-container");
const paymentReviewContainer = document.getElementById(
    "payment-review-container"
);



// ==================================
// LOAD ORGANISER PAYMENT DETAILS
// ==================================

async function loadOrganiserPaymentDetails() {
    console.log("LOAD ORGANISER PAYMENT DETAILS CALLED");

    paymentContainer.insertAdjacentHTML(
        "beforeend",
        "<p>Loading organiser payment details...</p>"
    );
    try {

        const paymentData = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/payment-details`
        );
        console.log("PAYMENT DATA RECEIVED:", paymentData);

        console.log("PAYMENT CONTAINER:", paymentContainer);

        paymentContainer.insertAdjacentHTML("beforeend", `

            <div class="organiser-payment-card">

                <h3>Organiser Payment Details</h3>

                <p>
                    <strong>Account Holder:</strong>
                    ${paymentData.accountHolderName}
                </p>

                <p>
                    <strong>UPI ID:</strong>
                    <span id="organiser-upi-id">
                        ${paymentData.upiId}
                    </span>
                </p>

                <button
                    type="button"
                    id="copy-upi-btn"
                >
                    Copy UPI ID
                </button>

                <h4>Scan QR Code to Pay</h4>

                <img
                    src="${API_ORIGIN}${paymentData.qrCode}"
                    alt="Organiser UPI QR Code"
                    width="200"
                >

            </div>

        `);

        // COPY UPI ID

        document.getElementById("copy-upi-btn")
            .addEventListener("click", async function () {

                try {

                    await navigator.clipboard.writeText(
                        paymentData.upiId
                    );

                    alert("UPI ID copied successfully!");

                } catch (error) {

                    alert("Unable to copy UPI ID.");

                }

            });

    } catch (error) {

        paymentContainer.insertAdjacentHTML(
            "beforeend",
            `<p>${error.message}</p>`
        );

    }

}

// ================= LOAD ORGANISER PAYMENT REVIEWS =================

async function loadPaymentReviews() {

    console.log("LOAD PAYMENT REVIEWS FUNCTION CALLED");

    if (!paymentReviewContainer) return;

    try {

        paymentReviewContainer.innerHTML =
            "<p>Loading submitted payments...</p>";

        console.log("ABOUT TO CALL PAYMENT API:", groupCode);
        const data = await apiRequest(
            `/payments/group/${groupCode}`
        );

        if (!data.success || !data.payments) {
            throw new Error("Unable to load group payments.");
        }

        const submittedPayments = data.payments.filter(
            payment =>
                payment.paymentRoundNumber === data.currentPaymentRound &&
                payment.status === "Submitted"
        );

        console.log("PAYMENT REVIEW RESULTS:", {
            totalPayments: data.payments.length,
            submittedPayments: submittedPayments.length,
            submittedPaymentDetails: submittedPayments
        });
        if (submittedPayments.length === 0) {

            paymentReviewContainer.innerHTML =
                "<p>No submitted payments awaiting review.</p>";

            return;
        }

        paymentReviewContainer.innerHTML = "";

        submittedPayments.forEach(payment => {

            const card = document.createElement("div");

            card.className = "payment-review-card";

            card.innerHTML = `
                <h4>${payment.member?.name || "Unknown Member"}</h4>

                <p>
                    Contribution:
                    ₹${Number(payment.amount).toFixed(2)}
                </p>

                <p>
    Transaction Reference:
    ${payment.upiTransactionRef || "Not provided"}
</p>

${
    payment.paymentScreenshot
        ? `
            <div class="payment-screenshot">
                <p><strong>Payment Screenshot:</strong></p>

                <a
                    href="${payment.paymentScreenshot}"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <img
                        src="${payment.paymentScreenshot}"
                        alt="Member payment screenshot"
                        style="
                            width: 180px;
                            max-height: 250px;
                            object-fit: contain;
                            border: 1px solid #ccc;
                            border-radius: 8px;
                            cursor: pointer;
                        "
                    >
                </a>

                <p>Click image to view full size.</p>
            </div>
        `
        : "<p>Payment screenshot: Not provided</p>"
}

<p>Status: ${payment.status}</p>

                <button class="verify-payment-btn">
                    Verify Payment
                </button>

                <button class="reject-payment-btn">
                    Reject Payment
                </button>
            `;

            card.querySelector(".verify-payment-btn")
                .addEventListener("click", () => {
                    reviewPayment(payment._id, "Verified");
                });

            card.querySelector(".reject-payment-btn")
                .addEventListener("click", () => {
                    reviewPayment(payment._id, "Rejected");
                });

            paymentReviewContainer.appendChild(card);

        });
        const reviewSection =
            paymentReviewContainer.closest(".payment-review-section");

        console.log("PAYMENT REVIEW RENDER CHECK:", {
            html: paymentReviewContainer.innerHTML,
            sectionDisplay: getComputedStyle(reviewSection).display,
            sectionVisibility: getComputedStyle(reviewSection).visibility,
            sectionHeight: reviewSection.getBoundingClientRect().height
        });


    } catch (error) {

        console.error("Payment Review Error:", error);

        paymentReviewContainer.innerHTML = `
            <p>${error.message}</p>
        `;
    }
}

// ================= REVIEW MEMBER PAYMENT =================

async function reviewPayment(paymentId, status) {

    const action = status === "Verified" ? "verify" : "reject";

    const confirmed = confirm(
        `Are you sure you want to ${action} this payment?`
    );

    if (!confirmed) return;

    try {

        const data = await apiRequest(
            `/payments/group/${groupCode}/${paymentId}/verify`,
            {
                method: "PUT",
                body: JSON.stringify({ status })
            }
        );

        alert(data.message || `Payment ${action}ed successfully!`);

        await loadPaymentReviews();

    } catch (error) {

        console.error("Payment Review Error:", error);

        alert(error.message || "Failed to review payment.");

    }
}

console.log(
    "Payment function status:",
    typeof loadOrganiserPaymentDetails
);

// ==================================
// LOAD GROUP DETAILS
// ==================================

async function loadGroupDetails() {
    console.log("LOAD GROUP DETAILS STARTED");
    const loggedInUser = JSON.parse(
        localStorage.getItem("hostelLoggedInUser") || "null"
    );

    const loggedInUserId =
        loggedInUser?.id || loggedInUser?._id;

    if (!groupCode) {
        groupCodeElement.textContent = "No group code provided.";
        return;
    }

    try {

        const data = await apiRequest(
            `/groups/${encodeURIComponent(groupCode)}`
        );

        const group = data.group;

        console.log("GROUP DATA LOADED:", group);

        // ==================================
        // GROUP HEADER
        // ==================================

        groupCodeElement.textContent =
            `Group Code: ${group.groupCode}`;


        // ==================================
        // GROUP SUMMARY
        // ==================================

        console.log("GROUP SUMMARY DATA:", data);
        console.log("GROUP TOTAL:", data.groupTotal);

        summaryContainer.innerHTML = `
            <p>
                <strong>Total Members:</strong>
                ${data.totalMembers}
            </p>

            <p>
                <strong>Combined Contribution:</strong>
                ₹${data.groupTotal}
            </p>

            <p>
                <strong>Target:</strong>
                ₹200
            </p>

        <p>
            <strong>Status:</strong>
            ${data.groupTotal >= 200
                ? "✓ Target Reached"
                : `₹${200 - data.groupTotal} more required`}
        </p>
        `;


        // ==================================
        // GROUP MEMBERS
        // ==================================

        membersContainer.innerHTML = "";

        group.members.forEach(member => {

            let contribution = 0;

            (member.items || []).forEach(item => {

                if (item.price !== null && item.price !== undefined) {

                    contribution +=
                        Number(item.price) * Number(item.quantity);

                }

            });

            const card = document.createElement("div");
            card.className = "member-card";

            card.innerHTML = `
                <h4>${member.name}</h4>

                <p>${member.email || ""}</p>

                <p>
                    <strong>Contribution:</strong>
                    ₹${contribution}
                </p>
            `;

            membersContainer.appendChild(card);

        });


        // ==================================
        // SHARED SHOPPING CART
        // GROUPED BY STUDENT
        // ==================================

        cartContainer.innerHTML = "";

        let hasItems = false;

        group.members.forEach(member => {

            const memberItems = member.items || [];


            // ==================================
            // IDENTIFY MEMBER
            // ==================================

            const memberId = String(
                member.userId?._id || member.userId
            );

            const isMyCart =
                memberId === String(loggedInUserId);


            // ==================================
            // MEMBER COLUMN
            // ==================================

            const memberColumn = document.createElement("div");

            memberColumn.className = "member-cart-column";


            // MEMBER NAME

            const memberHeading = document.createElement("h3");

            memberHeading.textContent = member.name;

            memberColumn.appendChild(memberHeading);


            // PRODUCTS CONTAINER

            const productsContainer = document.createElement("div");

            productsContainer.className = "member-cart-products";


            // ==================================
            // CHECK EMPTY CART
            // ==================================

            if (memberItems.length === 0) {

                productsContainer.innerHTML =
                    "<p>No products added yet.</p>";

            } else {

                hasItems = true;

                // ==================================
                // EACH PRODUCT
                // ==================================

                memberItems.forEach(item => {

                    const hasPrice =
                        item.price !== null &&
                        item.price !== undefined;

                    const itemTotal = hasPrice
                        ? Number(item.price) * Number(item.quantity)
                        : null;

                    const isOrganiser =
                        String(group.createdBy) === String(loggedInUserId);


                    // ==================================
                    // PRODUCT CARD
                    // ==================================

                    const productCard = document.createElement("div");

                    productCard.className = "cart-item";

                    productCard.innerHTML = `

        <h4>${item.name}</h4>

        <p>
            Price:
            ${hasPrice ? "₹" + item.price : "Price unavailable"}
        </p>

        <p>
            Quantity: ${item.quantity}
        </p>

        <p>
            <strong>
                Subtotal:
                ${hasPrice ? "₹" + itemTotal : "Awaiting price"}
            </strong>
        </p>

        <p style="color: ${item.priceVerifiedByOrganiser ? "green" : "orange"
                        };">
            ${item.priceVerifiedByOrganiser
                            ? "✓ Price Verified"
                            : "⚠ Awaiting Organiser Verification"
                        }
        </p>

    `;


                    // ==================================
                    // ORGANISER PRODUCT VERIFICATION
                    // ==================================

                    if (
                        isOrganiser &&
                        (!group.status || group.status === "Open")
                    ) {

                        const verifyButton =
                            document.createElement("button");

                        verifyButton.textContent =
                            item.priceVerifiedByOrganiser
                                ? "Edit & Reverify Price"
                                : "Verify Product";

                        verifyButton.className = "platform-button";


                        verifyButton.addEventListener(
                            "click",
                            async function () {

                                const updatedName = prompt(
                                    "Enter verified product name:",
                                    item.name
                                );

                                if (
                                    updatedName === null ||
                                    !updatedName.trim()
                                ) {
                                    return;
                                }


                                const updatedPrice = prompt(
                                    "Enter verified product price:",
                                    item.price
                                );

                                if (updatedPrice === null) {
                                    return;
                                }


                                const price = Number(updatedPrice);

                                if (
                                    !Number.isFinite(price) ||
                                    price <= 0
                                ) {

                                    alert("Please enter a valid product price.");

                                    return;

                                }


                                try {

                                    verifyButton.disabled = true;

                                    verifyButton.textContent = "Verifying...";


                                    await apiRequest(

                                        `/groups/${encodeURIComponent(groupCode)}/items/${item._id}/verify`,

                                        {
                                            method: "PUT",

                                            body: JSON.stringify({

                                                name: updatedName.trim(),

                                                price: price

                                            })
                                        }

                                    );


                                    alert("Product verified successfully!");

                                    await loadGroupDetails();


                                } catch (error) {

                                    console.error(
                                        "Product Verification Error:",
                                        error
                                    );

                                    alert(
                                        error.message ||
                                        "Unable to verify product."
                                    );

                                    verifyButton.disabled = false;

                                    verifyButton.textContent =
                                        "Verify Product";

                                }

                            }
                        );


                        productCard.appendChild(verifyButton);

                    }


                    // ==================================
                    // ONLY OWN PRODUCTS CAN BE MODIFIED
                    // ==================================

                    if (
                        isMyCart &&
                        (!group.status || group.status === "Open")
                    ) {

                        // ==================================
                        // QUANTITY CONTROLS
                        // ==================================

                        const quantityControls =
                            document.createElement("div");

                        quantityControls.className =
                            "quantity-controls";


                        // DECREASE BUTTON

                        const decreaseButton =
                            document.createElement("button");

                        decreaseButton.textContent = "−";

                        decreaseButton.disabled =
                            Number(item.quantity) <= 1;


                        // QUANTITY DISPLAY

                        const quantityDisplay =
                            document.createElement("span");

                        quantityDisplay.textContent = item.quantity;


                        // INCREASE BUTTON

                        const increaseButton =
                            document.createElement("button");

                        increaseButton.textContent = "+";


                        // ==================================
                        // UPDATE QUANTITY FUNCTION
                        // ==================================

                        async function changeQuantity(newQuantity) {

                            try {

                                decreaseButton.disabled = true;

                                increaseButton.disabled = true;

                                await apiRequest(

                                    `/groups/${encodeURIComponent(groupCode)}/items/${item._id}`,

                                    {
                                        method: "PUT",

                                        body: JSON.stringify({
                                            quantity: newQuantity
                                        })
                                    }

                                );

                                await loadGroupDetails();

                            } catch (error) {

                                console.error(
                                    "Quantity Update Error:",
                                    error
                                );

                                alert(
                                    error.message ||
                                    "Unable to update quantity."
                                );

                                decreaseButton.disabled =
                                    Number(item.quantity) <= 1;

                                increaseButton.disabled = false;

                            }

                        }


                        // DECREASE QUANTITY

                        decreaseButton.addEventListener(
                            "click",
                            async function () {

                                const currentQuantity =
                                    Number(item.quantity);

                                if (currentQuantity <= 1) {
                                    return;
                                }

                                await changeQuantity(
                                    currentQuantity - 1
                                );

                            }
                        );


                        // INCREASE QUANTITY

                        increaseButton.addEventListener(
                            "click",
                            async function () {

                                const currentQuantity =
                                    Number(item.quantity);

                                await changeQuantity(
                                    currentQuantity + 1
                                );

                            }
                        );


                        // APPEND QUANTITY CONTROLS

                        quantityControls.appendChild(decreaseButton);

                        quantityControls.appendChild(quantityDisplay);

                        quantityControls.appendChild(increaseButton);

                        productCard.appendChild(quantityControls);


                        // ==================================
                        // REMOVE PRODUCT BUTTON
                        // ==================================

                        const removeButton =
                            document.createElement("button");

                        removeButton.textContent = "Remove";

                        removeButton.className = "remove-item-btn";


                        removeButton.addEventListener(
                            "click",
                            async function () {

                                const confirmDelete = confirm(
                                    "Are you sure you want to remove this product?"
                                );

                                if (!confirmDelete) {
                                    return;
                                }

                                try {

                                    removeButton.disabled = true;

                                    await apiRequest(

                                        `/groups/${encodeURIComponent(groupCode)}/items/${item._id}`,

                                        {
                                            method: "DELETE"
                                        }

                                    );

                                    alert("Product removed successfully!");

                                    await loadGroupDetails();

                                } catch (error) {

                                    console.error(
                                        "Remove Product Error:",
                                        error
                                    );

                                    alert(
                                        error.message ||
                                        "Unable to remove product."
                                    );

                                    removeButton.disabled = false;

                                }

                            }
                        );


                        productCard.appendChild(removeButton);

                    }

                    // ==================================
                    // APPEND PRODUCT CARD
                    // ==================================

                    productsContainer.appendChild(productCard);

                });

            }


            // ==================================
            // APPEND MEMBER COLUMN
            // ==================================

            memberColumn.appendChild(productsContainer);

            cartContainer.appendChild(memberColumn);

        });


        // ==================================
        // EMPTY GROUP MESSAGE
        // ==================================

        if (!hasItems) {

            cartContainer.innerHTML =
                "<p>No items added yet.</p>";

        }

        console.log("REACHED GROUP PAYMENT BUTTON SECTION");

        // ==================================
        // GROUP PAYMENT BUTTON
        // ==================================

        paymentContainer.innerHTML = `

            <button
                id="manage-payment-btn"
                class="platform-button"
            >
                Manage Group Payments
            </button>

        `;


        document.getElementById("manage-payment-btn")
            .addEventListener("click", function () {

                window.location.href =
                    `payment.html?groupCode=${encodeURIComponent(group.groupCode)}`;

            });

        // LOAD ORGANISER PAYMENT DETAILS
        await loadOrganiserPaymentDetails();

        // LOAD PAYMENT REVIEWS FOR ORGANISER ONLY

        const isGroupOrganiser =
            String(group.createdBy?._id || group.createdBy) ===
            String(loggedInUserId);

        console.log("Group organiser check:", {
            groupCreatedBy: group.createdBy,
            loggedInUserId: loggedInUserId,
            isGroupOrganiser: isGroupOrganiser
        });

        console.log("PAYMENT REVIEW DEBUG:", {
            isGroupOrganiser,
            loggedInUserId,
            createdBy: group.createdBy,
            reviewContainerFound: !!paymentReviewContainer,
            reviewSectionFound: !!paymentReviewContainer?.closest(".payment-review-section")
        });

        if (isGroupOrganiser) {

            await loadPaymentReviews();

        } else {

            const reviewSection =
                paymentReviewContainer?.closest(".payment-review-section");

            if (reviewSection) {
                reviewSection.style.display = "none";
            }

        }

        // ==================================
        // SELECTED PLATFORM
        // + PAYMENT VERIFICATION
        // ==================================

        const platform = group.selectedPlatform;

        if (platform) {

            platformContainer.innerHTML = `

                <p>
                    <strong>${platform.name}</strong>
                </p>

                <p id="payment-check-message">
                    Checking group payment status...
                </p>

            `;


            try {

                const paymentData = await apiRequest(

                    `/payments/group/${encodeURIComponent(group.groupCode)}/completion`

                );


                const messageContainer =
                    document.getElementById("payment-check-message");


                // ALL PAYMENTS VERIFIED

                if (paymentData.allPaymentsVerified) {

                    messageContainer.innerHTML = `

                        <p style="color: green;">
                            ✓ All group payments verified!
                        </p>

                        <a
                            href="${platform.website}"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="platform-button"
                        >
                            Proceed to ${platform.name}
                        </a>

                    `;

                } else {

                    messageContainer.innerHTML = `

                        <p style="color: orange;">
                            Payment verification pending.
                        </p>

                        <p>
                            All members must have verified payments
                            before proceeding.
                        </p>

                    `;

                }

            } catch (error) {

                platformContainer.innerHTML += `

                    <p style="color: red;">
                        Unable to check payment status:
                        ${error.message}
                    </p>

                `;

            }

        } else {

            platformContainer.innerHTML =
                "<p>No shopping platform selected yet.</p>";

        }


    } catch (error) {

        console.error("Group Details Error:", error);

        groupCodeElement.textContent =
            `Unable to load group: ${error.message}`;

    }

}


// ==================================
// LOAD WHEN PAGE OPENS
// ==================================

document.addEventListener(
    "DOMContentLoaded",
    loadGroupDetails
);


// ==================================
// ADD PRODUCT LINK TO GROUP
// ==================================

const addProductButton =
    document.getElementById("add-product-btn");


addProductButton.addEventListener(
    "click",
    async function () {

        const productUrl =
            document.getElementById("product-url").value.trim();


        const quantity = Number(
            document.getElementById("product-quantity").value
        );


        const message =
            document.getElementById("product-message");


        // VALIDATE URL

        if (!productUrl) {

            message.textContent =
                "Please enter a product URL.";

            return;

        }


        // VALIDATE QUANTITY

        if (!Number.isSafeInteger(quantity) || quantity < 1) {

            message.textContent =
                "Please enter a valid quantity.";

            return;

        }


        try {

            addProductButton.disabled = true;

            addProductButton.textContent = "Adding...";

            message.textContent = "";


            // ==================================
            // API REQUEST
            // ==================================

            await apiRequest(

                `/groups/${encodeURIComponent(groupCode)}/items`,

                {
                    method: "POST",

                    body: JSON.stringify({

                        productUrl: productUrl,

                        quantity: quantity

                    })
                }

            );


            // SUCCESS MESSAGE

            message.style.color = "green";

            message.textContent =
                "Product link added successfully!";


            // RESET INPUTS

            document.getElementById("product-url").value = "";

            document.getElementById("product-quantity").value = 1;


            // REFRESH GROUP DETAILS

            await loadGroupDetails();


        } catch (error) {

            message.style.color = "red";

            message.textContent = error.message;

        } finally {

            addProductButton.disabled = false;

            addProductButton.textContent = "+ Add Product";

        }

    }
);