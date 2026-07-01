const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
    createExpense,
    getAllExpenses,
    getExpenseById,
    updateExpense,
    deleteExpense
} = require("../controllers/expenseController");

// =====================================
// Create Expense
// =====================================

router.post(
    "/",
    authMiddleware,
    upload.single("receiptImage"),
    createExpense
);

// =====================================
// Get All Expenses
// =====================================

router.get(
    "/",
    authMiddleware,
    getAllExpenses
);

// =====================================
// Get Expense By ID
// =====================================

router.get(
    "/:id",
    authMiddleware,
    getExpenseById
);

// =====================================
// Update Expense
// =====================================

router.put(
    "/:id",
    authMiddleware,
    upload.single("receiptImage"),
    updateExpense
);

// =====================================
// Delete Expense
// =====================================

router.delete(
    "/:id",
    authMiddleware,
    deleteExpense
);

module.exports = router;