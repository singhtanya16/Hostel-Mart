// CHECK ADMIN LOGIN
const token = localStorage.getItem("hostelToken");

if (!token) {
    alert("Please login first.");
    window.location.href = "login.html";
}

// HTML ELEMENTS
const totalUsersElement = document.getElementById("totalUsers");
const totalOrdersElement = document.getElementById("totalOrders");
const totalRevenueElement = document.getElementById("totalRevenue");

const usersTable = document.getElementById("usersTable");
const ordersTable = document.getElementById("ordersTable");

// SEARCH ELEMENTS
const userSearch = document.getElementById("userSearch");
const orderSearch = document.getElementById("orderSearch");
const statusFilter = document.getElementById("statusFilter");

// STORE DATA
let allUsers = [];
let allOrders = [];

// FORMAT CURRENCY
function formatCurrency(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

// CREATE TABLE CELL SAFELY
function createCell(value) {
    const td = document.createElement("td");
    td.textContent = value ?? "N/A";
    return td;
}

// DISPLAY USERS
function displayUsers(users) {
    usersTable.innerHTML = "";

    if (!users || users.length === 0) {
        const row = document.createElement("tr");
        const cell = createCell("No users found.");
        cell.colSpan = 3;
        row.appendChild(cell);
        usersTable.appendChild(row);
        return;
    }

    users.forEach(user => {
        const row = document.createElement("tr");

        row.appendChild(createCell(user.name));
        row.appendChild(createCell(user.email));
        row.appendChild(createCell(user.role));

        usersTable.appendChild(row);
    });
}
// SEARCH USERS
function searchUsers() {
    const searchText = userSearch.value.toLowerCase().trim();

    const filteredUsers = allUsers.filter(user => {
        return (
            (user.name || "").toLowerCase().includes(searchText) ||
            (user.email || "").toLowerCase().includes(searchText)
        );
    });

    displayUsers(filteredUsers);
}

// DISPLAY ORDERS
function displayOrders(orders) {
    ordersTable.innerHTML = "";

    if (!orders || orders.length === 0) {
        const row = document.createElement("tr");
        const cell = createCell("No orders found.");
        cell.colSpan = 4;
        row.appendChild(cell);
        ordersTable.appendChild(row);
        return;
    }

    orders.forEach(order => {
        const row = document.createElement("tr");

        const orderId = order._id
            ? String(order._id).slice(-8)
            : "N/A";

        row.appendChild(createCell(orderId));
        row.appendChild(createCell(order.groupCode));
        row.appendChild(createCell(formatCurrency(order.totalAmount)));
        row.appendChild(createCell(order.status));

        // ACTION COLUMN
        const actionCell = document.createElement("td");

        const statusSelect = document.createElement("select");

        const statuses = [
            "Placed",
            "Confirmed",
            "Preparing",
            "Out for Delivery",
            "Delivered"
        ];

        statuses.forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;

            if (status === order.status) {
                option.selected = true;
            }

            statusSelect.appendChild(option);
        });

        const updateButton = document.createElement("button");
        updateButton.textContent = "Update";

        updateButton.addEventListener("click", () => {
            updateOrderStatus(order._id, statusSelect.value);
        });

        actionCell.appendChild(statusSelect);
        actionCell.appendChild(updateButton);

        row.appendChild(actionCell);

        ordersTable.appendChild(row);
    });
}
// SEARCH AND FILTER ORDERS
function searchOrders() {
    const searchText = orderSearch.value.toLowerCase().trim();
    const selectedStatus = statusFilter.value;

    const filteredOrders = allOrders.filter(order => {

        const orderId = String(order._id || "").toLowerCase();
        const groupCode = String(order.groupCode || "").toLowerCase();
        const status = String(order.status || "");

        const matchesSearch =
            orderId.includes(searchText) ||
            groupCode.includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            status.toLowerCase() === selectedStatus.toLowerCase();

        return matchesSearch && matchesStatus;
    });

    displayOrders(filteredOrders);
}
// REVENUE ANALYTICS CHART
let revenueChart = null;

function renderRevenueChart() {

    const currentDate = new Date();
    const monthlyRevenue = {};

    // LAST 6 MONTHS
    for (let i = 5; i >= 0; i--) {
        const date = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth() - i,
            1
        );

        const key = `${date.getFullYear()}-${date.getMonth()}`;

        monthlyRevenue[key] = 0;
    }

    // CALCULATE REVENUE
    allOrders.forEach(order => {

        if (!order.createdAt) return;

        const orderDate = new Date(order.createdAt);

        if (isNaN(orderDate.getTime())) return;

        const key = `${orderDate.getFullYear()}-${orderDate.getMonth()}`;

        if (key in monthlyRevenue) {
            monthlyRevenue[key] += Number(order.totalAmount || 0);
        }
    });

    const labels = Object.keys(monthlyRevenue).map(key => {
        const [year, month] = key.split("-");

        return new Date(
            Number(year),
            Number(month),
            1
        ).toLocaleString("en-IN", {
            month: "short",
            year: "numeric"
        });
    });

    const values = Object.values(monthlyRevenue);

    const ctx = document.getElementById("revenueChart");

    if (revenueChart) {
        revenueChart.destroy();
    }

    revenueChart = new Chart(ctx, {
        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Monthly Revenue (₹)",
                data: values,
                backgroundColor: "#ff3030",
                borderRadius: 6
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    labels: {
                        color: "#ffffff"
                    }
                }
            },

            scales: {
                x: {
                    ticks: {
                        color: "#ffffff"
                    },
                    grid: {
                        color: "#333333"
                    }
                },

                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#ffffff"
                    },
                    grid: {
                        color: "#333333"
                    }
                }
            }
        }
    });
}
// ORDERS BY STATUS CHART
let statusChart = null;

function renderStatusChart() {

    const statuses = [
        "Placed",
        "Confirmed",
        "Preparing",
        "Out for Delivery",
        "Delivered"
    ];

    // COUNT ORDERS BY STATUS
    const statusCounts = statuses.map(status => {

        return allOrders.filter(order =>
            String(order.status || "").toLowerCase() === status.toLowerCase()
        ).length;

    });

    const ctx = document.getElementById("statusChart");

    if (statusChart) {
        statusChart.destroy();
    }

    statusChart = new Chart(ctx, {

        type: "doughnut",

        data: {
            labels: statuses,

            datasets: [{
                data: statusCounts,

                backgroundColor: [
                    "#ff3030",
                    "#ff8c42",
                    "#ffd166",
                    "#06d6a0",
                    "#118ab2"
                ],

                borderWidth: 2,
                borderColor: "#191919"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: "#ffffff",
                        padding: 20
                    }
                }
            }
        }
    });
}

// UPDATE ORDER STATUS
async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await apiRequest(
            `/orders/${orderId}/status`,
            {
                method: "PUT",
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        alert(response.message || "Order status updated successfully!");

        // Refresh dashboard
        await loadAdminDashboard();

    } catch (error) {
        alert("Failed to update order: " + error.message);
    }
}

// LOAD ADMIN DASHBOARD DATA
async function loadAdminDashboard() {
    try {
        const [usersData, ordersData] = await Promise.all([
            apiRequest("/admin/users"),
            apiRequest("/admin/orders")
        ]);

        const users = usersData.users || [];
        const orders = ordersData.orders || [];

        // STORE DATA FOR SEARCH AND FILTER
        allUsers = users;
        allOrders = orders;

        // UPDATE STATISTICS
        totalUsersElement.textContent =
            usersData.totalUsers ?? users.length;

        totalOrdersElement.textContent =
            ordersData.totalOrders ?? orders.length;

        const revenue = orders.reduce((sum, order) => {
            return sum + Number(order.totalAmount || 0);
        }, 0);

        totalRevenueElement.textContent = formatCurrency(revenue);

        // UPDATE TABLES
        displayUsers(users);
        displayOrders(orders);
        // RENDER REVENUE CHART
        renderRevenueChart();
        // RENDER ORDER STATUS CHART
        renderStatusChart();

    } catch (error) {
        console.error("Admin Dashboard Error:", error);

        alert("Unable to load dashboard: " + error.message);

        if (
            error.message.toLowerCase().includes("admin") ||
            error.message.includes("403")
        ) {
            window.location.href = "index.html";
        } else if (
            error.message.toLowerCase().includes("token") ||
            error.message.includes("401")
        ) {
            localStorage.removeItem("hostelToken");
            localStorage.removeItem("hostelLoggedInUser");
            window.location.href = "login.html";
        }
    }
}

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("hostelToken");
    localStorage.removeItem("hostelLoggedInUser");

    window.location.href = "login.html";
});


// SEARCH EVENT LISTENERS
userSearch.addEventListener("input", searchUsers);

orderSearch.addEventListener("input", searchOrders);

statusFilter.addEventListener("change", searchOrders);

// LOAD DATA
loadAdminDashboard();