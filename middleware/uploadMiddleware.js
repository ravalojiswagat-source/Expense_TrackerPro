const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ======================================
// Storage Configuration
// ======================================

const storage = multer.diskStorage({

    destination: function (req, file, cb) {

        fs.mkdirSync("uploads/receipts", { recursive: true });

        cb(null, "uploads/receipts");

    },

    filename: function (req, file, cb) {

        const uniqueName =
            Date.now() +
            "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname);

        cb(null, uniqueName);

    }

});

// ======================================
// File Filter
// ======================================

const fileFilter = (req, file, cb) => {

    const allowedTypes = /jpeg|jpg|png|webp/;

    const extension = allowedTypes.test(
        path.extname(file.originalname).toLowerCase()
    );

    const mimeType = allowedTypes.test(file.mimetype);

    if (extension && mimeType) {

        cb(null, true);

    } else {

        cb(new Error("Only JPG, JPEG, PNG and WEBP images are allowed."));

    }

};

// ======================================
// Upload Configuration
// ======================================

const upload = multer({

    storage,

    fileFilter,

    limits: {

        fileSize: 5 * 1024 * 1024

    }

});

module.exports = upload;