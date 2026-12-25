// AUTHENTICATION PROTECTION

const loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser")
);

const authToken = localStorage.getItem("hostelToken");

if (!loggedInUser || !authToken) {
    alert("Please login to view your orders!");
    window.location.href = "login.html";
}


let orders = [];

const container = document.getElementById("orders-container");

const orderStatuses = [
    "Placed",
    "Confirmed",
    "Preparing",
    "Out for Delivery",
    "Delivered"
];

function getStatusIndex(status) {
    const index = orderStatuses.findIndex(
        s => s.toLowerCase() === String(status || "").toLowerCase()
    );

    return index === -1 ? 0 : index;
}

// FETCH AND DISPLAY ORDERS FROM MONGODB
async function displayOrders() {

    container.innerHTML = "<h3>Loading your orders...</h3>";

    try {

        const data = await apiRequest("/orders/my-orders");

        orders = (data.orders || []).map(order => ({

            orderId: order._id,
            groupCode: order.groupCode,

            date: new Date(order.createdAt).toLocaleString(),

            estimatedDelivery: "To be confirmed",

            status: order.status,

            total: order.totalAmount,

            members: order.members || [],

            items: (order.items || []).map(item => ({
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                subtotal: item.price * item.quantity,
                memberName: "-"
            }))

        }));

        if (orders.length === 0) {

            container.innerHTML = `
                <div class="empty-orders">
                    <h2>No Orders Yet!</h2>
                    <p>Your group orders will appear here.</p>
                    <a href="index.html">Start Shopping</a>
                </div>
            `;

            return;
        }

        container.innerHTML = "";

        orders.forEach((order, index) => {

            const membersHTML = order.members.map(member => `
                <div class="member-row">
                    <span>${member.name}</span>
                    <strong>₹${member.contribution || 0}</strong>
                </div>
            `).join("");

            const currentStep = getStatusIndex(order.status);

            const timelineHTML = orderStatuses.map((status, step) => `
                <div class="tracking-step ${step <= currentStep ? "completed" : ""}">
                    <div class="tracking-dot">
                        ${step < currentStep ? "✓" : step + 1}
                    </div>
                    <span>${status}</span>
                </div>
            `).join("");

            container.innerHTML += `
                <div class="order-card">

                    <div class="order-header">
                        <h3>Order #${order.orderId}</h3>
                        <span class="status">${order.status}</span>
                    </div>

                    <div class="order-info">
                        <p><strong>Group Code:</strong> ${order.groupCode}</p>
                        <p><strong>Order Date:</strong> ${order.date}</p>
                        <p><strong>Estimated Delivery:</strong>
                            ${order.estimatedDelivery}
                        </p>
                    </div>

                    <div class="order-members">
                        <h4>Member Contributions</h4>
                        ${membersHTML}
                    </div>

                    <div class="order-total">
                        Total: ₹${order.total}
                    </div>

                    <button class="receipt-btn"
                        onclick="downloadReceipt(${index})">
                        Download Receipt
                    </button>

<a href="payment.html?orderId=${order.orderId}"
   class="receipt-btn">
    Pay Now / View Payment
</a>
                    <div class="tracking-section">
                        <h4>Order Tracking</h4>

                        <div class="tracking-timeline">
                            ${timelineHTML}
                        </div>

                        <p>
                            Current Status: <strong>${order.status}</strong>
                        </p>
             </div>

                </div>
            `;


        });

    } catch (error) {

        container.innerHTML = `
            <div class="empty-orders">
                <h2>Unable to Load Orders</h2>
                <p>${error.message}</p>
                <button onclick="displayOrders()">Try Again</button>
            </div>
        `;

    }
}

// DOWNLOAD PDF RECEIPT
function downloadReceipt(index) {

    const order = orders[index];

    const itemsHTML = (order.items || []).map(item => `
        <tr>
            <td>${item.name}</td>
            <td>${item.memberName || "-"}</td>
            <td>${item.quantity}</td>
            <td>₹${item.price}</td>
            <td>₹${item.subtotal}</td>
        </tr>
    `).join("");

    const membersHTML = (order.members || []).map(member => `
        <tr>
            <td>${member.name}</td>
            <td>₹${member.contribution}</td>
        </tr>
    `).join("");

    const receiptWindow = window.open("", "_blank");

    if (!receiptWindow) {
        alert("Please allow pop-ups to download your receipt.");
        return;
    }

    receiptWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>HostelMart Receipt - ${order.orderId}</title>

            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 35px;
                    color: #222;
                }

                .receipt {
                    max-width: 750px;
                    margin: auto;
                    border: 2px solid #222;
                    padding: 30px;
                }

                h1 {
                    color: #e32636;
                    text-align: center;
                }

                h2 {
                    border-bottom: 2px solid #e32636;
                    padding-bottom: 8px;
                }

                .info {
                    line-height: 1.9;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 15px;
                }

                th, td {
                    border: 1px solid #ccc;
                    padding: 10px;
                    text-align: left;
                }

                th {
                    background: #eee;
                }

                .total {
                    text-align: right;
                    font-size: 23px;
                    font-weight: bold;
                    margin-top: 25px;
                }

                .footer {
                    text-align: center;
                    margin-top: 35px;
                    color: #777;
                }

                @media print {
                    body {
                        padding: 0;
                    }
                }
            </style>
        </head>

        <body>

            <div class="receipt">

                <h1>HostelMart</h1>

                <p style="text-align:center;">
                    Your Hostel Shopping Partner
                </p>

                <h2>Order Receipt</h2>

                <div class="info">
                    <p><strong>Order ID:</strong> ${order.orderId}</p>
                    <p><strong>Group Code:</strong> ${order.groupCode}</p>
                    <p><strong>Order Date:</strong> ${order.date}</p>
                    <p><strong>Estimated Delivery:</strong>
                        ${order.estimatedDelivery || "Not available"}
                    </p>
                    <p><strong>Status:</strong> ${order.status}</p>
                </div>

                <h2>Product Details</h2>

                <table>
                    <tr>
                        <th>Product</th>
                        <th>Member</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Subtotal</th>
                    </tr>

                    ${itemsHTML || `
                        <tr>
                            <td colspan="5">
                                Product details unavailable for this older order.
                            </td>
                        </tr>
                    `}
                </table>

                <h2>Member Contributions</h2>

                <table>
                    <tr>
                        <th>Member</th>
                        <th>Contribution</th>
                    </tr>

                    ${membersHTML}
                </table>

                <div class="total">
                    Grand Total: ₹${order.total}
                </div>

                <div class="footer">
                    <p>Thank you for shopping with HostelMart!</p>
                    <p>Happy Shopping ❤️</p>
                </div>

            </div>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>

        </body>
        </html>
    `);

    receiptWindow.document.close();
}


// INITIALIZE
displayOrders();