const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const mobilePattern = /^[+]?[\d\s()-]{7,18}$/;
const pincodePattern = /^\d{6}$/;

function passwordError(password) {
    if (typeof password !== "string" || !password) return "Password is required";
    if (password.length < 4) return "Password must be at least 4 characters";
    if (password.length > 72) return "Password must be 72 characters or fewer";
    return ""; // numbers-only, letters-only or mixed are all accepted
}

const FREE_SHIPPING_THRESHOLD = 999;
const SHIPPING_FEE = 49;
const shippingFor = (subtotal) => (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);

function parseAddress(input = {}) {
    const clean = (v) => (typeof v === "string" ? v.trim() : "");
    const a = {
        label: clean(input.label) || "Home",
        fullName: clean(input.fullName),
        phone: clean(input.phone),
        line1: clean(input.line1),
        line2: clean(input.line2),
        city: clean(input.city),
        state: clean(input.state),
        pincode: clean(input.pincode)
    };
    if (!a.fullName) return { error: "Full name is required" };
    if (!mobilePattern.test(a.phone)) return { error: "Please enter a valid phone number" };
    if (!a.line1) return { error: "Address line 1 is required" };
    if (!a.city) return { error: "City is required" };
    if (!a.state) return { error: "State is required" };
    if (!pincodePattern.test(a.pincode)) return { error: "Pincode must be 6 digits" };
    return { value: a };
}

module.exports = { emailPattern, mobilePattern, passwordError, shippingFor, parseAddress };
