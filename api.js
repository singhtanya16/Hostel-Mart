window.API_BASE_URL = "https://hostelmart-backend-7eaw.onrender.com/api";
window.API_ORIGIN = window.API_BASE_URL.replace(/\/api\/?$/, "");

// Reusable API request function
async function apiRequest(endpoint, options = {}) {

    const token = localStorage.getItem("hostelToken");

    const headers = {
        ...options.headers
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (
        options.body &&
        !(options.body instanceof FormData)
    ) {
        headers["Content-Type"] = "application/json";
    }

    console.log("API REQUEST URL:", `${API_BASE_URL}${endpoint}`);

    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
            ...options,
            headers
        }
    );

    const responseText = await response.text();

    let data;

    try {
        data = responseText ? JSON.parse(responseText) : {};
    } catch (error) {
        console.error("NON-JSON RESPONSE STATUS:", response.status);
        console.error("NON-JSON RESPONSE URL:", response.url);
        console.error("NON-JSON RESPONSE BODY:", responseText.slice(0, 500));

        throw new Error(
            `Server returned HTML instead of JSON. HTTP ${response.status}`
        );
    }

    if (!response.ok) {
        console.error("API ERROR STATUS:", response.status);
        console.error("API ERROR RESPONSE:", data);

        throw new Error(data.message || "API request failed");
    }

    return data;
}