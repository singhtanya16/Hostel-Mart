// AUTHENTICATION CHECK

const loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser")
);

const authToken = localStorage.getItem("hostelToken");

if (!loggedInUser || !authToken) {
    alert("Please login first!");
    window.location.href = "login.html";
}


// GET ORDER ID FROM URL

const params = new URLSearchParams(window.location.search);
const orderId = params.get("orderId");

const form = document.getElementById("external-order-form");
const message = document.getElementById("confirmation-message");
const button = document.getElementById("confirm-order-btn");


// CREATE ORDER SUMMARY CONTAINER

const summary = document.createElement("div");
summary.id = "order-summary";

form.parentElement.insertBefore(summary, form);


// LOAD ORDER DETAILS

async function loadOrderDetails() {

    if (!orderId) {
        message.textContent = "Order ID is missing.";
        form.style.display = "none";
        return;
    }

    try {

        const data = await apiRequest(
            `/orders/${encodeURIComponent(orderId)}`
        );

        const order = data.order;

        summary.innerHTML = `
            <h3>Order Summary</h3>
            <p><strong>Group:</strong> ${order.groupCode}</p>
            <p><strong>Estimated Amount:</strong> ₹${order.totalAmount}</p>
            <p><strong>Platform:</strong> ${order.selectedPlatform?.name || "Not selected"}</p>
        `;

        if (order.externalOrderReference) {

            form.style.display = "none";

            message.innerHTML = `
                <h3>✓ External Order Already Confirmed</h3>
                <p>Reference: ${order.externalOrderReference}</p>
                <p>Actual Amount: ₹${order.actualOrderAmount}</p>
                <a href="orders.html">View My Orders</a>
            `;

        }

    } catch (error) {

        console.error("Order Loading Error:", error);

        message.textContent =
            `Unable to load order: ${error.message}`;

        form.style.display = "none";

    }

}


// CONFIRM EXTERNAL ORDER

form.addEventListener("submit", async function (event) {

    event.preventDefault();

    const externalOrderReference =
        document.getElementById("external-reference").value.trim();

    const actualOrderAmount =
        Number(document.getElementById("actual-amount").value);

    if (!externalOrderReference || actualOrderAmount <= 0) {

        alert("Please enter valid order details.");

        return;
    }

    button.disabled = true;
    button.textContent = "Confirming...";

    try {

        const data = await apiRequest(
            `/orders/${encodeURIComponent(orderId)}/confirm-external`,
            {
                method: "PUT",

                body: JSON.stringify({
                    externalOrderReference,
                    actualOrderAmount
                })
            }
        );

        message.innerHTML = `
            <h2>🎉 External Order Confirmed!</h2>

            <p>${data.message}</p>

            <p>
                <strong>Order Reference:</strong>
                ${data.order.externalOrderReference}
            </p>

            <p>
                <strong>Shopping Platform:</strong>
                ${data.order.selectedPlatform.name}
            </p>

            <p>
                <strong>Actual Amount:</strong>
                ₹${data.order.actualOrderAmount}
            </p>

            <a href="orders.html">Track Your Group Order</a>
        `;

        form.style.display = "none";

    } catch (error) {

        console.error("Order Confirmation Error:", error);

        message.textContent = error.message;

        button.disabled = false;
        button.textContent = "Confirm My Order";

    }

});


// INITIALIZE PAGE

loadOrderDetails();