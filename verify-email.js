const message = document.getElementById("verification-message");
const loginLink = document.getElementById("login-link");

async function verifyEmail() {

    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");

    if (!token) {
        message.textContent = "Invalid verification link. Token is missing.";
        return;
    }

    try {

        const response = await fetch(
            `${window.API_BASE_URL}/auth/verify-email?token=${encodeURIComponent(token)}`
        );

        const data = await response.json();

        message.textContent = data.message;

        if (response.ok) {
            loginLink.style.display = "inline-block";
        }

    } catch (error) {

        message.textContent =
            "Unable to connect to the server. Please try again.";

    }
}

verifyEmail();