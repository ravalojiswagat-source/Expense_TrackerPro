const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    createTrip,
    getAllTrips,
    getTripById,
    updateTrip,
    deleteTrip
} = require("../controllers/tripController");

// ==============================
// Create Trip
// ==============================
router.post("/", authMiddleware, createTrip);

// ==============================
// Get All Trips
// ==============================
router.get("/", authMiddleware, getAllTrips);

// ==============================
// Get Trip By ID
// ==============================
router.get("/:id", authMiddleware, getTripById);

// ==============================
// Update Trip
// ==============================
router.put("/:id", authMiddleware, updateTrip);

// ==============================
// Delete Trip
// ==============================
router.delete("/:id", authMiddleware, deleteTrip);

module.exports = router;