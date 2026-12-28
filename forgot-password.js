const forgotForm = document.getElementById("forgot-password-form");

const emailInput = document.getElementById("email");
const forgotMessage = document.getElementById("forgot-message");
const forgotButton = document.getElementById("forgot-btn");

forgotForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = emailInput.value.trim().toLowerCase();

    forgotMessage.textContent = "";

    forgotButton.disabled = true;
    forgotButton.textContent = "Please wait...";

    try {

        const response = await fetch(
            `${window.API_BASE_URL}/auth/forgot-password`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({ email })
            }
        );

        const data = await response.json();

        forgotMessage.textContent = data.message;

        if (response.ok) {
            forgotForm.reset();
        }

    } catch (error) {

        forgotMessage.textContent =
            "Unable to connect to the server. Please try again.";

    } finally {

        forgotButton.disabled = false;
        forgotButton.textContent = "Send Reset Link";

    }

});