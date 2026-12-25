// AUTHENTICATION PROTECTION

const loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser")
);

const authToken = localStorage.getItem("hostelToken");

if (!loggedInUser || !authToken) {
    alert("Please login to access your dashboard!");
    window.location.href = "login.html";
}



document.addEventListener("DOMContentLoaded", function () {

    const user = JSON.parse(localStorage.getItem("hostelLoggedInUser"));
    console.log("Logged-in user:", user);
    const orders = JSON.parse(localStorage.getItem("hostelOrders")) || [];
    const groups = JSON.parse(localStorage.getItem("hostelGroups")) || {};

    if (!user) {
        alert("Please login first!");
        window.location.href = "login.html";
        return;
    }

    // PROFILE DETAILS
    document.getElementById("user-name").textContent = user.name;
    document.getElementById("profile-name").textContent = user.name;
    document.getElementById("profile-email").textContent = user.email;
    document.getElementById("profile-avatar").textContent =
        user.name.charAt(0).toUpperCase();

    // ORDER STATISTICS
    document.getElementById("total-orders").textContent = orders.length;

    document.getElementById("active-orders").textContent =
        orders.filter(order =>
            !["Delivered", "Cancelled"].includes(order.status)
        ).length;

    document.getElementById("completed-orders").textContent =
        orders.filter(order => order.status === "Delivered").length;

    document.getElementById("cancelled-orders").textContent =
        orders.filter(order => order.status === "Cancelled").length;

    // DISPLAY GROUPS
    displayMyGroups();
    displayNotifications();
    displayLiveGroups();


    async function displayMyGroups() {

        const container = document.getElementById("groups-container");

        if (!container) return;

        try {

            container.innerHTML = "<p>Loading your groups...</p>";

            const data = await apiRequest("/groups/my-groups");
            console.log("MY GROUPS API RESPONSE:", data);
            const myGroups = data.groups;

            if (!myGroups || myGroups.length === 0) {

                container.innerHTML = `
                <div class="no-groups">
                    <h3>No Groups Found</h3>
                    <p>Create or join a group to see it here.</p>
                    <a href="index.html#group" style="color:#ff3333;">
                        Explore Group Buying →
                    </a>
                </div>
            `;

                return;
            }

            container.innerHTML = "";

            myGroups.forEach(group => {

                let total = 0;

                group.members.forEach(member => {

                    (member.items || []).forEach(item => {

                        total += Number(item.price) * Number(item.quantity);

                    });

                });

                const remaining = Math.max(0, 200 - total);

                const platform = group.selectedPlatform;
                const createdById = group.createdBy?._id || group.createdBy;
const currentUserId = user.id || user._id;

const isOrganiser = String(createdById) === String(currentUserId);

                const card = document.createElement("div");

                card.className = "group-card";
                card.style.position = "relative";

                card.innerHTML = `
                <h3>Group: ${group.groupCode}</h3>

                <p><strong>Members:</strong> ${group.members.length}</p>

                <p><strong>Combined Contribution:</strong> ₹${total}</p>

                <p><strong>Shopping Platform:</strong>
                    ${platform ? platform.name : "Not selected yet"}
                </p>

                <span class="group-status">
                    ${total >= 200
                        ? "✓ Ordering Unlocked"
                        : "₹" + remaining + " more required"}
                </span>

                <button class="view-group-btn">View Group</button>

${platform ? `<button class="open-platform-btn">Open ${platform.name}</button>` : `<p>Waiting for organiser to select a platform.</p>`}
${isOrganiser ? `
    <div class="organiser-upi-section">

        <h4>Organiser Payment Details</h4>

        <form class="group-upi-form" data-group-code="${group.groupCode}">

            <label>UPI ID</label>
            <input
                type="text"
                name="upiId"
                placeholder="example@upi"
                value="${group.upiId || ""}"
                required
            >

            <label>Account Holder Name</label>
            <input
                type="text"
                name="accountHolderName"
                placeholder="Enter account holder name"
                value="${group.accountHolderName || ""}"
                required
            >

            <label>Upload UPI QR Code</label>
            <input
                type="file"
                name="qrCode"
                accept="image/jpeg,image/png,image/webp"
            >

            ${group.qrCode ? `
                <p>Current QR Code:</p>
                <img
                    src="http://localhost:5000${group.qrCode}"
                    alt="UPI QR Code"
                    class="upi-qr-preview"
                    width="150"
                >
            ` : `
                <p>No QR code uploaded yet.</p>
            `}

            <button type="submit">Save Payment Details</button>

        </form>

    </div>
` : ""}
                
            `;
                // VIEW GROUP DETAILS BUTTON
                // SAVE ORGANISER UPI DETAILS
                const upiForm = card.querySelector(".group-upi-form");

                if (upiForm) {

                    upiForm.addEventListener("submit", async (event) => {

                        event.preventDefault();

                        try {

                            const groupCode = upiForm.dataset.groupCode;

                            const upiId = upiForm.querySelector(
                                '[name="upiId"]'
                            ).value.trim();

                            const accountHolderName = upiForm.querySelector(
                                '[name="accountHolderName"]'
                            ).value.trim();

                            const qrInput = upiForm.querySelector(
                                '[name="qrCode"]'
                            );

                            const qrFile = qrInput.files[0];

                            // UPLOAD QR CODE IF A NEW FILE IS SELECTED
                            if (qrFile) {

                                const formData = new FormData();

                                formData.append("groupCode", groupCode);
                                formData.append("qrCode", qrFile);

                                await apiRequest("/payments/upload-qr", {
                                    method: "POST",
                                    body: formData
                                });

                            }

                            // SAVE UPI DETAILS TO GROUP
                            await apiRequest(
                                `/payments/group/${encodeURIComponent(groupCode)}/upi`,
                                {
                                    method: "PUT",
                                    body: JSON.stringify({
                                        upiId,
                                        accountHolderName
                                    })
                                }
                            );

                            alert("Payment details saved successfully!");

                            // REFRESH GROUP CARDS
                            displayMyGroups();

                        } catch (error) {

                            console.error("UPI Details Error:", error);

                            alert(error.message);

                        }

                    });

                }
                card.querySelector(".view-group-btn").addEventListener("click", () => {
                    window.location.href = `group.html?code=${encodeURIComponent(group.groupCode)}`;
                });

                if (platform) {

                    card.querySelector(".open-platform-btn").addEventListener("click", () => {

                        window.open(
                            platform.website,
                            "_blank",
                            "noopener,noreferrer"
                        );

                    });

                }

                container.appendChild(card);

            });

        } catch (error) {

            console.error("Dashboard Groups Error:", error);

            container.innerHTML = `
            <p>Unable to load groups: ${error.message}</p>
        `;

        }

    }

    function displayNotifications() {

        const container = document.getElementById("notifications-container");

        if (!container) return;

        const orders = JSON.parse(localStorage.getItem("hostelOrders")) || [];

        const notifications = [];

        orders.forEach(order => {

            let title = "";
            let message = "";

            switch (order.status) {

                case "Confirmed":
                    title = "Order Confirmed";
                    message = `Your group order ${order.orderId} has been confirmed.`;
                    break;

                case "Preparing":
                    title = "Order Being Prepared";
                    message = `Your order ${order.orderId} is being prepared.`;
                    break;

                case "Out for Delivery":
                    title = "Out for Delivery";
                    message = `Your order ${order.orderId} is on its way!`;
                    break;

                case "Delivered":
                    title = "Order Delivered";
                    message = `Your order ${order.orderId} has been delivered.`;
                    break;

                case "Cancelled":
                    title = "Order Cancelled";
                    message = `Your order ${order.orderId} has been cancelled.`;
                    break;

                default:
                    title = "Order Placed";
                    message = `Your order ${order.orderId} has been placed.`;
            }

            notifications.push({
                title,
                message,
                date: order.date
            });
        });

        if (notifications.length === 0) {
            container.innerHTML = `
            <div class="no-notifications">
                No notifications yet.
            </div>
        `;
            return;
        }

        container.innerHTML = notifications.reverse().map(notification => `
        <div class="notification-card">
            <h3>${notification.title}</h3>
            <p>${notification.message}</p>
            <div class="notification-date">${notification.date}</div>
        </div>
    `).join("");
    }

});

// DISPLAY LIVE GROUPS
async function displayLiveGroups() {

    const container = document.getElementById("live-groups-container");

    if (!container) return;

    try {

        container.innerHTML = "<p>Loading available groups...</p>";

        // Fetch live groups and my existing groups
        const [liveData, myGroupsData] = await Promise.all([
            apiRequest("/groups/live"),
            apiRequest("/groups/my-groups")
        ]);

        const myGroupCodes = (myGroupsData.groups || [])
            .map(group => group.groupCode);

        // Hide groups the logged-in student has already joined
        const availableGroups = (liveData.groups || [])
            .filter(group => !myGroupCodes.includes(group.groupCode));

        if (availableGroups.length === 0) {

            container.innerHTML = `
                <div class="no-groups">
                    <h3>No New Groups Available</h3>
                    <p>There are currently no other open groups to join.</p>
                </div>
            `;

            return;
        }

        container.innerHTML = "";

        availableGroups.forEach(group => {

            const card = document.createElement("div");

            card.className = "group-card";

            const platformName = group.platform
                ? group.platform.name
                : "Not selected";

            card.innerHTML = `
                <h3>Group: ${group.groupCode}</h3>

                <p><strong>Shopping Platform:</strong> ${platformName}</p>

                <p><strong>Members:</strong> ${group.membersCount}</p>

                <p class="group-status">● Open for joining</p>

                <button class="join-live-group-btn">
                    Join Group
                </button>
            `;

            const joinButton = card.querySelector(".join-live-group-btn");

            joinButton.addEventListener("click", async () => {

                try {

                    joinButton.disabled = true;
                    joinButton.textContent = "Joining...";

                    await apiRequest("/groups/join", {
                        method: "POST",
                        body: JSON.stringify({
                            groupCode: group.groupCode
                        })
                    });

                    alert("Successfully joined group " + group.groupCode + "!");

                    await displayMyGroups();
                    await displayLiveGroups();

                } catch (error) {

                    alert(error.message);

                    joinButton.disabled = false;
                    joinButton.textContent = "Join Group";

                }

            });

            container.appendChild(card);

        });

    } catch (error) {

        console.error("Live Groups Error:", error);

        container.innerHTML = `
            <p>Unable to load live groups: ${error.message}</p>
        `;

    }
}

// LOGOUT
function logoutDashboard() {

    const confirmLogout = confirm("Are you sure you want to logout?");

    if (confirmLogout) {
        localStorage.removeItem("hostelLoggedInUser");
        localStorage.removeItem("activeGroupCode");
        window.location.href = "login.html";
    }
}