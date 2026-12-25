const API_BASE_URL = "https://hostelmart-backend-7eaw.onrender.com/api";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");
// Reusable API request function
async function apiRequest(endpoint, options = {}) {

    const token = localStorage.getItem("hostelToken");

    const headers = {
        ...options.headers
    };

    // Attach JWT token automatically
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    // Set JSON content type when sending a body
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

    const data = await response.json();

    if (!response.ok) {
    console.error("API ERROR STATUS:", response.status);
    console.error("API ERROR RESPONSE:", data);

    throw new Error(data.message || "API request failed");
}

    return data;
}