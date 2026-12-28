const resetForm = document.getElementById("reset-password-form");

const newPassword = document.getElementById("new-password");
const confirmPassword = document.getElementById("confirm-password");

const resetMessage = document.getElementById("reset-message");
const resetButton = document.getElementById("reset-btn");

resetForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    resetMessage.textContent = "";

    const password = newPassword.value;
    const confirm = confirmPassword.value;

    if (password.length < 6) {
        resetMessage.textContent =
            "Password must contain at least 6 characters.";
        return;
    }

    if (password !== confirm) {
        resetMessage.textContent =
            "Passwords do not match.";
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (!token) {
        resetMessage.textContent =
            "Invalid or missing password reset token.";
        return;
    }

    resetButton.disabled = true;
    resetButton.textContent = "Please wait...";

    try {

        const response = await fetch(
            `${window.API_BASE_URL}/auth/reset-password`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    token,
                    password
                })
            }
        );

        const data = await response.json();

        resetMessage.textContent = data.message;

        if (response.ok) {
            resetForm.reset();
            resetButton.style.display = "none";
        }

    } catch (error) {

        resetMessage.textContent =
            "Unable to connect to the server. Please try again.";

    } finally {

        if (resetButton.style.display !== "none") {
            resetButton.disabled = false;
            resetButton.textContent = "Reset Password";
        }

    }

});