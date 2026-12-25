// ==================================
// AUTHENTICATION CHECK
// ==================================

const loggedInUser = JSON.parse(
    localStorage.getItem("hostelLoggedInUser")
);

const authToken = localStorage.getItem("hostelToken");

if (!loggedInUser || !authToken) {
    alert("Please login first!");
    window.location.href = "login.html";
}


// ==================================
// GET HTML ELEMENTS
// ==================================

const groupCodeInput = document.getElementById("group-code");
const searchInput = document.getElementById("product-search");
const categoryFilter = document.getElementById("category-filter");
const priceSort = document.getElementById("price-sort");
const searchButton = document.getElementById("search-btn");
const productsGrid = document.getElementById("products-grid");
const messageContainer = document.getElementById("catalogue-message");
const viewGroupButton = document.getElementById("view-group-btn");
const paginationContainer = document.getElementById("pagination");


// ==================================
// PAGINATION VARIABLES
// ==================================

const productsPerPage = 20;

let currentPage = 1;

let allProducts = [];


// ==================================
// SET ACTIVE GROUP CODE
// ==================================

const params = new URLSearchParams(window.location.search);

const urlGroupCode = params.get("code");

const savedGroupCode =
    urlGroupCode || localStorage.getItem("activeGroupCode");

if (savedGroupCode) {
    groupCodeInput.value = savedGroupCode;
}


// ==================================
// LOAD PRODUCTS FROM MONGODB
// ==================================

async function loadProducts() {

    console.log("Products Grid:", productsGrid);
    console.log("Pagination:", paginationContainer);

    productsGrid.innerHTML = "<p>Loading products...</p>";

    paginationContainer.innerHTML = "";

    messageContainer.textContent = "";

    try {

        const search = searchInput.value.trim();

        const category = categoryFilter.value;

        const queryParams = new URLSearchParams();

        if (search) {
            queryParams.append("search", search);
        }

        if (category !== "All") {
            queryParams.append("category", category);
        }

        const endpoint =
            `/products?${queryParams.toString()}`;

        const data = await apiRequest(endpoint);
        console.log("API RESPONSE:", data);
        console.log("PRODUCTS:", data.products);

        allProducts = data.products || [];

        currentPage = 1;

        renderProducts();

    } catch (error) {

        console.error("Product Loading Error:", error);

        productsGrid.innerHTML = "";

        paginationContainer.innerHTML = "";

        messageContainer.textContent =
            `Unable to load products: ${error.message}`;

    }

}


// ==================================
// DISPLAY PRODUCTS
// ==================================

function renderProducts() {

    let products = [...allProducts];


    // PRICE SORTING

    const sortValue = priceSort.value;

    if (sortValue === "low-high") {

        products.sort((a, b) =>
            Number(a.price) - Number(b.price)
        );

    }
    else if (sortValue === "high-low") {

        products.sort((a, b) =>
            Number(b.price) - Number(a.price)
        );

    }


    productsGrid.innerHTML = "";

    paginationContainer.innerHTML = "";


    if (products.length === 0) {

        productsGrid.innerHTML =
            "<p>No products found.</p>";

        return;
    }


    // CALCULATE TOTAL PAGES

    const totalPages = Math.ceil(
        products.length / productsPerPage
    );


    if (currentPage > totalPages) {
        currentPage = totalPages;
    }


    // GET CURRENT PAGE PRODUCTS

    const startIndex =
        (currentPage - 1) * productsPerPage;

    const endIndex =
        startIndex + productsPerPage;

    const pageProducts =
        products.slice(startIndex, endIndex);


    // CREATE PRODUCT CARDS

    pageProducts.forEach(product => {

        const card = document.createElement("div");

        card.className = "product-card";


        // PRODUCT IMAGE

        const image = document.createElement("img");

        image.className = "product-image";

        image.src = product.image ||
            "https://placehold.co/400x400?text=Product";

        image.alt = product.name;

        image.onerror = function () {

            this.onerror = null;

            this.src =
                "https://placehold.co/400x400?text=Image+Unavailable";

        };


        // PRODUCT INFORMATION

        const info = document.createElement("div");

        info.className = "product-info";


        const category = document.createElement("p");

        category.className = "product-category";

        category.textContent = product.category;


        const name = document.createElement("h3");

        name.className = "product-name";

        name.textContent = product.name;


        const price = document.createElement("p");

        price.className = "product-price";

        price.textContent = `₹${product.price}`;


        // QUANTITY INPUT

        const quantityInput = document.createElement("input");

        quantityInput.type = "number";

        quantityInput.className = "quantity-input";

        quantityInput.min = "1";

        quantityInput.step = "1";

        quantityInput.value = "1";


        // ADD TO GROUP CART BUTTON

        const addButton = document.createElement("button");

        addButton.className = "add-cart-btn";

        addButton.textContent = "Add to Group Cart";


        addButton.addEventListener("click", async function () {

            const quantity = Number(quantityInput.value);

            const groupCode =
                groupCodeInput.value.trim().toUpperCase();


            if (!groupCode) {

                messageContainer.textContent =
                    "Please enter your group code first.";

                groupCodeInput.focus();

                return;
            }


            if (
                !Number.isSafeInteger(quantity) ||
                quantity < 1
            ) {

                messageContainer.textContent =
                    "Please enter a valid quantity.";

                return;
            }


            addButton.disabled = true;

            addButton.textContent = "Adding...";

            messageContainer.textContent = "";


            try {

                const data = await apiRequest(
                    `/groups/${encodeURIComponent(groupCode)}/items`,
                    {
                        method: "POST",

                        body: JSON.stringify({
                            productId: product.productId,
                            quantity: quantity
                        })
                    }
                );


                // SAVE ACTIVE GROUP CODE

                localStorage.setItem(
                    "activeGroupCode",
                    groupCode
                );


                messageContainer.textContent =
                    `${product.name} added successfully! Group Total: ₹${data.groupTotal}`;

                addButton.textContent = "Added ✓";

                quantityInput.value = "1";


            } catch (error) {

                console.error("Add To Cart Error:", error);

                messageContainer.textContent =
                    error.message;

                addButton.textContent =
                    "Add to Group Cart";

            } finally {

                addButton.disabled = false;

                if (addButton.textContent === "Adding...") {

                    addButton.textContent =
                        "Add to Group Cart";

                }

            }

        });


        // BUILD PRODUCT CARD

        info.appendChild(category);

        info.appendChild(name);

        info.appendChild(price);

        info.appendChild(quantityInput);

        info.appendChild(addButton);

        card.appendChild(image);

        card.appendChild(info);

        productsGrid.appendChild(card);

    });


    // DISPLAY PAGINATION

    renderPagination(totalPages);

}


// ==================================
// PAGINATION FUNCTION
// ==================================

function renderPagination(totalPages) {

    paginationContainer.innerHTML = "";

    if (totalPages <= 1) {
        return;
    }


    // PREVIOUS BUTTON

    const previousButton = document.createElement("button");

    previousButton.textContent = "Previous";

    previousButton.disabled = currentPage === 1;

    previousButton.addEventListener("click", function () {

        if (currentPage > 1) {

            currentPage--;

            renderProducts();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        }

    });

    paginationContainer.appendChild(previousButton);


    // PAGE NUMBERS

    for (let page = 1; page <= totalPages; page++) {

        const pageButton = document.createElement("button");

        pageButton.textContent = page;

        if (page === currentPage) {
            pageButton.classList.add("active");
        }

        pageButton.addEventListener("click", function () {

            currentPage = page;

            renderProducts();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        });

        paginationContainer.appendChild(pageButton);

    }


    // NEXT BUTTON

    const nextButton = document.createElement("button");

    nextButton.textContent = "Next";

    nextButton.disabled = currentPage === totalPages;

    nextButton.addEventListener("click", function () {

        if (currentPage < totalPages) {

            currentPage++;

            renderProducts();

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        }

    });

    paginationContainer.appendChild(nextButton);

}


// ==================================
// SEARCH PRODUCTS
// ==================================

searchButton.addEventListener("click", loadProducts);

searchInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {

        loadProducts();

    }

});


// ==================================
// CATEGORY FILTER
// ==================================

categoryFilter.addEventListener("change", loadProducts);


// ==================================
// PRICE SORTING
// ==================================

priceSort.addEventListener("change", function () {

    currentPage = 1;

    renderProducts();

});


// ==================================
// VIEW GROUP CART
// ==================================

viewGroupButton.addEventListener("click", function () {

    const groupCode =
        groupCodeInput.value.trim().toUpperCase();


    if (!groupCode) {

        alert("Please enter your group code first!");

        groupCodeInput.focus();

        return;
    }


    localStorage.setItem("activeGroupCode", groupCode);

    window.location.href =
        `group.html?code=${encodeURIComponent(groupCode)}`;

});


// ==================================
// INITIALIZE CATALOGUE
// ==================================

loadProducts();