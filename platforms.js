let availablePlatforms = [];
let selectedPlatformId = null;
let currentGroupCode = null;


// ================= LOAD PLATFORMS =================

const loadPlatforms = async () => {

    const container = document.getElementById("platform-container");

    try {

        const data = await apiRequest("/platforms");

        availablePlatforms = data.platforms || [];

        container.innerHTML = "";

        availablePlatforms.forEach(platform => {

            const card = document.createElement("div");

            card.className = "platform-card";

            card.innerHTML = `
                <h3>${platform.name}</h3>
                <p>Available for group shopping</p>
                <button class="select-platform-btn">
                    Select Platform
                </button>
            `;

            card.querySelector("button").addEventListener("click", () => {

                selectedPlatformId = platform._id;

                document.querySelectorAll(".platform-card").forEach(card => {
                    card.classList.remove("selected");
                });

                card.classList.add("selected");

                document.getElementById("selected-platform").textContent =
                    "Selected: " + platform.name;

                document.getElementById("confirm-platform-btn").disabled = false;

            });

            container.appendChild(card);

        });

    } catch (error) {

        container.innerHTML = `<p>${error.message}</p>`;

    }

};


// ================= LOAD GROUP =================

const loadGroup = async () => {

    const groupCode = document.getElementById("group-code").value.trim();

    const message = document.getElementById("group-message");

    if (!groupCode) {

        message.textContent = "Please enter your group code.";

        return;

    }

    try {

        const data = await apiRequest(
            `/groups/${groupCode.toUpperCase()}`
        );

        currentGroupCode = data.group.groupCode;

        localStorage.setItem("activeGroupCode", currentGroupCode);

        message.textContent =
            "Group loaded successfully! Members: " +
            data.totalMembers;

        // SHOW EXISTING PLATFORM

        if (data.group.selectedPlatform) {

            const existingPlatform = data.group.selectedPlatform;

            selectedPlatformId =
                typeof existingPlatform === "object"
                    ? existingPlatform._id
                    : existingPlatform;

            const platform = availablePlatforms.find(
                item => item._id === selectedPlatformId
            );

            if (platform) {

                document.getElementById("selected-platform").textContent =
                    "Already selected: " + platform.name;

                document.getElementById("confirm-platform-btn").disabled = true;

            }

        }

    } catch (error) {

        currentGroupCode = null;

        message.textContent = error.message;

    }

};


// ================= CONFIRM PLATFORM =================

const confirmPlatform = async () => {

    if (!currentGroupCode) {

        alert("Please load your group first!");

        return;

    }

    if (!selectedPlatformId) {

        alert("Please select a shopping platform!");

        return;

    }

    try {

        const data = await apiRequest(
            `/groups/${currentGroupCode}/platform`,
            {
                method: "PUT",
                body: JSON.stringify({
                    platformId: selectedPlatformId
                })
            }
        );

        alert(data.message);

        document.getElementById("selected-platform").textContent =
            "Confirmed: " + data.selectedPlatform.name;

        const openAppBtn = document.getElementById(
            "open-shopping-app-btn"
        );

        if (!openAppBtn) {

            const button = document.createElement("button");

            button.textContent =
                "Open " + data.selectedPlatform.name;

            button.id = "open-shopping-app-btn";

            button.onclick = () => {

                window.open(
                    data.selectedPlatform.website,
                    "_blank",
                    "noopener,noreferrer"
                );

            };

            document.querySelector(".selection-section")
                .appendChild(button);

        }

        document.getElementById("confirm-platform-btn").disabled = true;

    } catch (error) {

        alert(error.message);

    }

};


// ================= BUTTON EVENTS =================

document.getElementById("load-group-btn")
    .addEventListener("click", loadGroup);

document.getElementById("confirm-platform-btn")
    .addEventListener("click", confirmPlatform);


// ================= INITIALIZE =================

const initializePlatformPage = async () => {

    await loadPlatforms();

    const urlParams = new URLSearchParams(window.location.search);

    const groupCodeFromURL =
        urlParams.get("groupCode") ||
        localStorage.getItem("activeGroupCode");

    if (groupCodeFromURL) {

        document.getElementById("group-code").value =
            groupCodeFromURL;

        await loadGroup();

    }

};

initializePlatformPage();