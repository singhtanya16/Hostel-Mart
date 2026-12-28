const authForm = document.getElementById("auth-form");

const formTitle = document.getElementById("form-title");
const formSubtitle = document.getElementById("form-subtitle");

const nameField = document.getElementById("name-field");
const nameInput = document.getElementById("name");
const collegeField = document.getElementById("college-field");
const collegeInput = document.getElementById("college");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const submitBtn = document.getElementById("submit-btn");
const switchBtn = document.getElementById("switch-btn");
const switchLabel = document.getElementById("switch-label");

const togglePassword = document.getElementById("toggle-password");
const errorMessage = document.getElementById("error-message");

const API_URL = `${window.API_BASE_URL}/auth`;

let isSignup = false;


// SWITCH LOGIN / SIGNUP

switchBtn.addEventListener("click", function () {

    isSignup = !isSignup;

    errorMessage.textContent = "";
    authForm.reset();

    if (isSignup) {

        formTitle.textContent = "Create Account";
        formSubtitle.textContent = "Join HostelMart today.";

        nameField.classList.remove("hidden");
        nameInput.required = true;
        collegeField.classList.remove("hidden");
        collegeInput.required = true;

        submitBtn.textContent = "Sign Up";

        switchLabel.textContent = "Already have an account?";
        switchBtn.textContent = "Login";

    } else {

        formTitle.textContent = "Welcome Back!";
        formSubtitle.textContent = "Login to continue shopping.";

        nameField.classList.add("hidden");
        nameInput.required = false;
        collegeField.classList.add("hidden");
        collegeInput.required = false;

        submitBtn.textContent = "Login";

        switchLabel.textContent = "Don't have an account?";
        switchBtn.textContent = "Sign Up";

    }

});


// SHOW / HIDE PASSWORD

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {

        passwordInput.type = "text";
        togglePassword.textContent = "Hide";

    } else {

        passwordInput.type = "password";
        togglePassword.textContent = "Show";

    }

});


// LOGIN / SIGNUP FUNCTIONALITY

authForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const name = nameInput.value.trim();
    const college = collegeInput.value.trim();

    errorMessage.textContent = "";

    if (password.length < 6) {

        errorMessage.textContent =
            "Password must contain at least 6 characters.";

        return;

    }

    if (isSignup && name.length < 2) {

        errorMessage.textContent = "Please enter a valid name.";
        return;

    }

    if (isSignup && college.length < 2) {

        errorMessage.textContent = "Please enter a valid college name.";
        return;

    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Please wait...";

    try {

        const endpoint = isSignup ? "/register" : "/login";

        const requestBody = isSignup
            ? { name, college, email, password }
            : { email, password };

        const response = await fetch(`${API_URL}${endpoint}`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(requestBody)

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(data.message || "Something went wrong.");

        }


        // SIGNUP SUCCESS

        if (isSignup) {

            alert(
                "Account created successfully! Please check your email and click the verification link before logging in."
            );

            authForm.reset();

            switchBtn.click();

        }


        // LOGIN SUCCESS

        else {

            localStorage.setItem("hostelToken", data.token);

            localStorage.setItem(
                "hostelLoggedInUser",
                JSON.stringify(data.user)
            );

            alert("Login successful! Welcome to HostelMart.");

            window.location.href = "index.html";

        }

    } catch (error) {

        errorMessage.textContent =
            error.message || "Unable to connect to server.";

    } finally {

        submitBtn.disabled = false;
        submitBtn.textContent = isSignup ? "Sign Up" : "Login";

    }

});