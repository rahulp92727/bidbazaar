const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const mobilePattern = /^[+]?[\d\s()-]{7,18}$/;
const pincodePattern = /^\d{6}$/;

/** Returns an error message, or "" when the password is acceptable. */
function passwordError(password) {
    if (typeof password !== "string" || !password) return "Password is required";
    if (password.length < 6 || password.length > 128) {
        return "Password must be between 6 and 128 characters";
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return "Password must contain at least one letter and one number";
    }
    return "";
}

const FREE_SHIPPING_THRESHOLD = 999;
const SHIPPING_FEE = 49;

function shippingFor(subtotal) {
    return subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
}

/** Validates + normalises an address object. Returns { value } or { error }. */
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
    if (!a.phone || !mobilePattern.test(a.phone)) {
        return { error: "Please enter a valid phone number" };
    }
    if (!a.line1) return { error: "Address line 1 is required" };
    if (!a.city) return { error: "City is required" };
    if (!a.state) return { error: "State is required" };
    if (!pincodePattern.test(a.pincode)) {
        return { error: "Pincode must be 6 digits" };
    }
    return { value: a };
}

module.exports = {
    emailPattern,
    mobilePattern,
    passwordError,
    shippingFor,
    parseAddress,
    FREE_SHIPPING_THRESHOLD,
    SHIPPING_FEE
};
