// ==========================================
// HOSTELMART GROUP PAYMENT SYSTEM
// ==========================================

let currentGroup = null;
let currentPayment = null;
let loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser") || "{}"
);

const paymentParams = new URLSearchParams(window.location.search);

const groupCode =
    paymentParams.get("groupCode") ||
    localStorage.getItem("activeGroupCode");

const userId = String(
    loggedInUser._id ||
    loggedInUser.id ||
    loggedInUser.userId ||
    ""
);

let isOrganiser = false;


// ==========================================
// AUTHENTICATION
// ==========================================

if (!localStorage.getItem("hostelToken")) {

    window.location.href = "login.html";

}

if (!groupCode) {

    alert("No active group found.");

    window.location.href = "index.html";

}


// ==========================================
// HELPER FUNCTIONS
// ==========================================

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


function formatPrice(amount) {

    return "₹" + Number(amount || 0).toFixed(2);

}


function showMessage(elementId, message, success = false) {

    const element = document.getElementById(elementId);

    if (!element) return;

    element.textContent = message;

    element.className = success ? "success" : "";

}


function getMemberId(member) {

    return String(
        member.userId?._id ||
        member.userId ||
        ""
    );

}


function getPaymentMemberName(payment) {

    return (
        payment.userId?.name ||
        payment.user?.name ||
        payment.member?.name ||
        payment.memberName ||
        payment.name ||
        "Group Member"
    );

}


function getPaymentId(payment) {

    return String(
        payment._id ||
        payment.id ||
        ""
    );

}


// ==========================================
// LOAD GROUP INFORMATION
// ==========================================

async function loadGroupInformation() {

    try {

        const data = await apiRequest(
            `/groups/${encodeURIComponent(groupCode)}`
        );

        currentGroup = data.group;

        if (!currentGroup) {

            throw new Error("Group not found.");

        }

        const organiserId = String(
            currentGroup.createdBy?._id ||
            currentGroup.createdBy ||
            ""
        );

        isOrganiser = organiserId === userId;

        displayGroupInformation();

        configureOrganiserControls();

        await loadOrganiserDetails();

        await loadMyContribution();

        await loadPaymentStatus();

        if (isOrganiser) {

            await loadAllPayments();

        }

    } catch (error) {

        console.error(error);

        document.getElementById(
            "order-info"
        ).textContent = error.message;

    }

}


// ==========================================
// DISPLAY GROUP INFORMATION
// ==========================================

function displayGroupInformation() {

    const startedAt = currentGroup.paymentRoundStartedAt
        ? new Date(currentGroup.paymentRoundStartedAt).toLocaleString()
        : "Not started";

    const deadline = currentGroup.paymentDeadline
        ? new Date(currentGroup.paymentDeadline).toLocaleString()
        : "Not available";

    document.getElementById("order-info").innerHTML = `

        <div class="info-row">
            <strong>Group Code:</strong>
            ${escapeHTML(currentGroup.groupCode)}
        </div>

        <div class="info-row">
            <strong>Group Status:</strong>
            ${escapeHTML(currentGroup.status)}
        </div>

        <div class="info-row">
            <strong>Payment Round:</strong>
            ${Number(currentGroup.paymentRoundNumber || 0)}
        </div>

        <div class="info-row">
            <strong>Payment Started:</strong>
            ${escapeHTML(startedAt)}
        </div>

        <div class="info-row">
            <strong>Payment Deadline:</strong>
            ${escapeHTML(deadline)}
        </div>

    `;

}


// ==========================================
// ORGANISER CONTROLS
// ==========================================

function configureOrganiserControls() {

    const controls = document.getElementById(
        "organiser-controls"
    );

    const verificationSection = document.getElementById(
        "organiser-verification-section"
    );

    if (isOrganiser) {

        controls.style.display = "block";

        verificationSection.style.display = "block";

    } else {

        controls.style.display = "none";

        verificationSection.style.display = "none";

    }

    const startButton = document.getElementById(
        "start-payment-round-btn"
    );

    startButton.disabled = (
        currentGroup.status !== "Open" ||
        !currentGroup.actualExternalBill ||
        !currentGroup.paymentsEnabled
    );

}


// ==========================================
// START PAYMENT ROUND
// ==========================================

document.getElementById(
    "start-payment-round-btn"
).addEventListener("click", async function () {

    if (!isOrganiser) {

        showMessage(
            "round-message",
            "Only the organiser can start a payment round."
        );

        return;

    }

    if (!confirm(
        "Are you sure you want to start the 5-minute payment round?"
    )) {

        return;

    }

    this.disabled = true;

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/start`,
            {
                method: "POST"
            }
        );

        showMessage(
            "round-message",
            data.message || "Payment round started successfully!",
            true
        );

        await loadGroupInformation();

    } catch (error) {

        showMessage(
            "round-message",
            error.message
        );

    } finally {

        this.disabled = false;

    }

});


// ==========================================
// ORGANISER UPI DETAILS
// ==========================================

async function loadOrganiserDetails() {

    const container = document.getElementById(
        "organiser-details"
    );

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/payment-details`
        );

        const qrCode = data.qrCode || "";

        const serverOrigin = API_BASE_URL.replace(/\/api\/?$/, "");

        const qrUrl = qrCode
            ? (
                qrCode.startsWith("http")
                    ? qrCode
                    : `${serverOrigin}${qrCode.startsWith("/") ? "" : "/"}${qrCode}`
            )
            : "";

        container.innerHTML = `

            <p>
                <strong>UPI ID:</strong>
                ${escapeHTML(data.upiId || "Not configured")}
            </p>

            <p>
                <strong>Account Holder:</strong>
                ${escapeHTML(data.accountHolderName || "Not configured")}
            </p>

            ${qrUrl
                ? `
                        <img
                            src="${escapeHTML(qrUrl)}"
                            alt="Organiser UPI QR Code"
                            style="max-width:220px; display:block; margin-top:15px;"
                        >
                    `
                : "<p>UPI QR code is not available.</p>"
            }

        `;

    } catch (error) {

        container.innerHTML = `
            <p>${escapeHTML(error.message)}</p>
        `;

    }

}


// ==========================================
// MEMBER CONTRIBUTION
// ==========================================

async function loadMyContribution() {

    const container = document.getElementById(
        "my-contribution"
    );

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/my-payment`
        );

        currentPayment = data.payment;

        if (!currentPayment) {

            container.innerHTML = `
                <p>No payment record found for the current round.</p>
            `;

            document.getElementById(
                "payment-form"
            ).style.display = "none";

            return;

        }

        const status = currentPayment.status || "Pending";

        container.innerHTML = `

            <p>
                <strong>Amount Due:</strong>
                ${formatPrice(currentPayment.amount)}
            </p>

            <p>
                <strong>Payment Status:</strong>
                ${escapeHTML(status)}
            </p>

            <p>
                <strong>Round:</strong>
                ${Number(currentPayment.roundNumber || currentGroup.paymentRoundNumber)}
            </p>

            ${currentPayment.upiTransactionRef
                ? `
                        <p>
                            <strong>Transaction Reference:</strong>
                            ${escapeHTML(currentPayment.upiTransactionRef)}
                        </p>
                    `
                : ""
            }

        `;

        const form = document.getElementById("payment-form");

        form.style.display = (
            status === "Pending" || status === "Rejected"
        ) ? "block" : "none";

    } catch (error) {

        container.innerHTML = `
            <p>${escapeHTML(error.message)}</p>
        `;

    }

}


// ==========================================
// SUBMIT MEMBER PAYMENT
// ==========================================

document.getElementById(
    "payment-form"
).addEventListener("submit", async function (event) {

    event.preventDefault();

    const reference = document.getElementById(
        "transactionReference"
    ).value.trim();

    const screenshotInput = document.getElementById(
        "paymentScreenshot"
    );

    const screenshot = screenshotInput.files[0];

    // REQUIRE AT LEAST ONE PAYMENT PROOF
    if (!reference && !screenshot) {

        showMessage(
            "payment-message",
            "Enter your UPI transaction reference or upload a payment screenshot."
        );

        return;
    }

    // VALIDATE REFERENCE
    if (reference.length > 100) {

        showMessage(
            "payment-message",
            "Transaction reference cannot exceed 100 characters."
        );

        return;
    }

    // VALIDATE SCREENSHOT SIZE
    if (screenshot && screenshot.size > 5 * 1024 * 1024) {

        showMessage(
            "payment-message",
            "Screenshot must be smaller than 5 MB."
        );

        return;
    }

    const button = this.querySelector("button");

    button.disabled = true;

    try {

        const formData = new FormData();

        if (reference) {
            formData.append("upiTransactionRef", reference);
        }

        if (screenshot) {
            formData.append("paymentScreenshot", screenshot);
        }

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/submit`,
            {
                method: "POST",
                body: formData
            }
        );

        showMessage(
            "payment-message",
            data.message || "Payment proof submitted successfully!",
            true
        );

        this.reset();

        await loadMyContribution();

        await loadPaymentStatus();

        if (isOrganiser) {
            await loadAllPayments();
        }

    } catch (error) {

        showMessage(
            "payment-message",
            error.message
        );

    } finally {

        button.disabled = false;

    }

});

// ==========================================
// LOAD ALL GROUP PAYMENTS
// ORGANISER ONLY
// ==========================================

async function loadAllPayments() {

    if (!isOrganiser) return;

    const container = document.getElementById(
        "organiser-payment-list"
    );

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}`
        );

        const payments = data.payments || [];

        if (payments.length === 0) {

            container.innerHTML = `
                <p>No payment records found.</p>
            `;

            return;

        }

        container.innerHTML = payments.map(payment => {

            const status = payment.status || "Pending";

            const paymentId = getPaymentId(payment);

            const name = getPaymentMemberName(payment);

            const canVerify = (
                status === "Submitted" &&
                payment.roundNumber === currentGroup.paymentRoundNumber
            );

            return `

                <div class="payment-card">

                    <h3>${escapeHTML(name)}</h3>

                    <p>
                        <strong>Amount:</strong>
                        ${formatPrice(payment.amount)}
                    </p>

                    <p>
                        <strong>Payment Round:</strong>
                        ${Number(payment.roundNumber || 0)}
                    </p>

                    <p>
                        <strong>Transaction Reference:</strong>
                        ${escapeHTML(payment.upiTransactionRef || "Not submitted")}
                    </p>

                    <p>
                        <strong>Status:</strong>
                        <span class="status">
                            ${escapeHTML(status)}
                        </span>
                    </p>

                    ${canVerify
                    ? `
                                <div class="action-buttons">

                                    <button
                                        type="button"
                                        onclick="verifyPayment('${escapeHTML(paymentId)}')">

                                        Verify Payment

                                    </button>

                                    <button
                                        type="button"
                                        class="reject-btn"
                                        onclick="rejectPayment('${escapeHTML(paymentId)}')">

                                        Reject Payment

                                    </button>

                                </div>
                            `
                    : ""
                }

                </div>

            `;

        }).join("");

    } catch (error) {

        container.innerHTML = `
            <p>${escapeHTML(error.message)}</p>
        `;

    }

}


// ==========================================
// VERIFY MEMBER PAYMENT
// ==========================================

async function verifyPayment(paymentId) {

    if (!confirm(
        "Have you checked your bank or UPI application and confirmed this payment?"
    )) {

        return;

    }

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/${encodeURIComponent(paymentId)}/verify`,
            {
                method: "PUT",
                body: JSON.stringify({
                    status: "Verified"
                })
            }
        );

        showMessage(
            "verification-message",
            data.message || "Payment verified successfully!",
            true
        );

        await refreshPaymentInformation();

    } catch (error) {

        showMessage(
            "verification-message",
            error.message
        );

    }

}


// ==========================================
// REJECT MEMBER PAYMENT
// ==========================================

async function rejectPayment(paymentId) {

    if (!confirm(
        "Are you sure you want to reject this payment?"
    )) {

        return;

    }

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/${encodeURIComponent(paymentId)}/verify`,
            {
                method: "PUT",
                body: JSON.stringify({
                    status: "Rejected"
                })
            }
        );

        showMessage(
            "verification-message",
            data.message || "Payment rejected.",
            true
        );

        await refreshPaymentInformation();

    } catch (error) {

        showMessage(
            "verification-message",
            error.message
        );

    }

}


// ==========================================
// REFRESH PAYMENT INFORMATION
// ==========================================

async function refreshPaymentInformation() {

    await loadGroupInformation();

}


// ==========================================
// REFRESH BUTTON
// ==========================================

document.getElementById(
    "refresh-payments-btn"
).addEventListener("click", async function () {

    this.disabled = true;

    await refreshPaymentInformation();

    this.disabled = false;

});


// ==========================================
// PAYMENT COMPLETION STATUS
// ==========================================

async function loadPaymentStatus() {

    const container = document.getElementById(
        "payment-status"
    );

    try {

        const data = await apiRequest(
            `/payments/group/${encodeURIComponent(groupCode)}/completion`
        );

        if (data.allPaymentsVerified) {

            container.innerHTML = `
                <p class="success">
                    All payments in the current round have been verified or settled.
                </p>
            `;

        } else {

            container.innerHTML = `
                <p>
                    ${escapeHTML(data.message || "Some payments are still pending.")}
                </p>
            `;

        }

    } catch (error) {

        container.innerHTML = `
            <p>${escapeHTML(error.message)}</p>
        `;

    }

}


// ==========================================
// INITIALIZE
// ==========================================

loadGroupInformation();
