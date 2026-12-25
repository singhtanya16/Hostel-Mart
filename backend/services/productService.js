const axios = require("axios");
const cheerio = require("cheerio");

// ==================================
// EXISTING PRODUCT SEARCH FUNCTION
// ==================================

const searchProducts = async (platform, query) => {

    const supportedPlatforms = [
        "blinkit",
        "zepto",
        "instamart"
    ];

    if (!supportedPlatforms.includes(platform)) {
        throw new Error("Unsupported shopping platform.");
    }

    if (!query || !query.trim()) {
        throw new Error("Product search query is required.");
    }

    return {
        platform,
        query,
        products: [],
        message: "Platform integration is not connected yet."
    };
};


// ==================================
// EXTRACT PRODUCT DETAILS FROM URL
// ==================================

const extractProductDetails = async (productUrl) => {

    let parsedUrl;

    try {
        parsedUrl = new URL(productUrl);
    } catch {
        throw new Error("Invalid product URL.");
    }

    if (parsedUrl.protocol !== "https:") {
        throw new Error("Only HTTPS product links are allowed.");
    }

    const hostname = parsedUrl.hostname.toLowerCase();

    const allowedDomains = [
        "blinkit.com",
        "zepto.com",
        "swiggy.com",
        "flipkart.com"
    ];

    const isAllowed = allowedDomains.some(domain =>
        hostname === domain ||
        hostname.endsWith("." + domain)
    );

    if (!isAllowed) {
        throw new Error("Unsupported shopping platform.");
    }

    try {

        const response = await axios.get(productUrl, {
            timeout: 10000,
            maxRedirects: 0,
            maxContentLength: 2 * 1024 * 1024,
            headers: {
                "User-Agent": "Mozilla/5.0",
                "Accept": "text/html"
            }
        });

        console.log("PRODUCT EXTRACTION FUNCTION REACHED");
        console.log("HTTP STATUS:", response.status);
        console.log("RESPONSE DATA:", response.data);
        console.log("PAGE TITLE:", cheerio.load(response.data)("title").text());

        const $ = cheerio.load(response.data);
        console.log("Zepto HTTP Status:", response.status);
        console.log("Zepto Page Title:", $("title").text());
        console.log(
            "Zepto OG Title:",
            $('meta[property="og:title"]').attr("content")
        );

        const name =
            $('meta[property="og:title"]').attr("content") ||
            $('meta[name="twitter:title"]').attr("content") ||
            $("title").text().trim();


        console.log("EXTRACTED NAME:", name);
        const image =
            $('meta[property="og:image"]').attr("content") ||
            $('meta[name="twitter:image"]').attr("content") ||
            null;

        let price =
            $('meta[property="product:price:amount"]').attr("content") ||
            $('meta[property="og:price:amount"]').attr("content") ||
            null;

        // CHECK STRUCTURED PRODUCT DATA
        if (!price) {
            $('script[type="application/ld+json"]').each((index, element) => {
                try {
                    const data = JSON.parse($(element).html());

                    const findPrice = (item) => {
                        if (!item || typeof item !== "object") return null;

                        if (item.offers) {
                            const offers = Array.isArray(item.offers)
                                ? item.offers
                                : [item.offers];

                            for (const offer of offers) {
                                if (offer.price) return offer.price;

                                if (offer.priceSpecification?.price) {
                                    return offer.priceSpecification.price;
                                }
                            }
                        }

                        if (Array.isArray(item)) {
                            for (const child of item) {
                                const result = findPrice(child);
                                if (result) return result;
                            }
                        }

                        if (item["@graph"]) {
                            return findPrice(item["@graph"]);
                        }

                        return null;
                    };

                    price = findPrice(data) || price;

                } catch (error) {
                    // Ignore invalid JSON-LD
                }
            });
        }

        // DEBUG PRODUCT DETAILS
        console.log("EXTRACTED NAME:", name);
        console.log("EXTRACTED IMAGE:", image);
        console.log("RAW PRICE:", price);

        return {
            name: name || null,
            image: image || null,
            price: price && !isNaN(Number(price))
                ? Number(price)
                : null,
            priceStatus: price && !isNaN(Number(price))
                ? "Available"
                : "Unavailable"
        };

    } catch (error) {

        console.log(
            "Product Extraction Failed:",
            error.message
        );

        return {
            name: null,
            image: null,
            price: null,
            priceStatus: "Unavailable"
        };
    }
};


// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    searchProducts,
    extractProductDetails
};