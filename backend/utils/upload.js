const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const ROOT = path.join(__dirname, "..", "uploads");
const ALLOWED = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };

function makeUploader(subdir, maxFiles = 1) {
    const dir = path.join(ROOT, subdir);
    fs.mkdirSync(dir, { recursive: true });
    return multer({
        storage: multer.diskStorage({
            destination: (req, file, cb) => cb(null, dir),
            filename: (req, file, cb) =>
                cb(null, `${Date.now()}-${crypto.randomBytes(5).toString("hex")}${ALLOWED[file.mimetype] || ".img"}`)
        }),
        limits: { fileSize: 3 * 1024 * 1024, files: maxFiles },
        fileFilter: (req, file, cb) => {
            if (ALLOWED[file.mimetype]) return cb(null, true);
            const err = new Error("Only JPG, PNG, WEBP or GIF images are allowed");
            err.status = 400;
            return cb(err);
        }
    });
}

/** Deletes files previously saved under /uploads (ignores seed images & URLs). */
function removeUploads(paths = []) {
    for (const p of paths) {
        if (typeof p === "string" && p.startsWith("/uploads/")) {
            const full = path.join(ROOT, p.replace("/uploads/", ""));
            if (full.startsWith(ROOT)) fs.unlink(full, () => {});
        }
    }
}

const publicPath = (subdir, file) => `/uploads/${subdir}/${file.filename}`;

module.exports = { makeUploader, removeUploads, publicPath };
