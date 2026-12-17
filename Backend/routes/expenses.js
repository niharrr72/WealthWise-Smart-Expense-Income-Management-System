const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Expense = require("../models/Expense");

const ALLOWED_CATEGORIES = ["Food", "Transport", "Entertainment", "Shopping", "Bills", "Health", "Other"];

function parseExpensePayload(body) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
        return { error: "Amount must be a positive number" };
    }

    const category = body.category;
    if (!ALLOWED_CATEGORIES.includes(category)) {
        return { error: `Category must be one of: ${ALLOWED_CATEGORIES.join(", ")}` };
    }

    const date = body.date ? new Date(body.date) : new Date();
    if (Number.isNaN(date.getTime())) {
        return { error: "Invalid date" };
    }

    return {
        data: {
            amount,
            category,
            description: typeof body.description === "string" ? body.description.trim() : "",
            date,
        },
    };
}

function escapeCsvCell(value) {
    const str = String(value ?? "").replace(/"/g, '""');
    return `"${str}"`;
}

// GET ALL EXPENSES
router.get("/", async (req, res) => {
    try {
        const expenses = await Expense.find().sort({ date: -1, createdAt: -1 });
        res.json(expenses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// EXPORT TO CSV (must come before /:id)
router.get("/export/csv", async (req, res) => {
    try {
        const expenses = await Expense.find().sort({ date: -1, createdAt: -1 });
        const csvHeader = "Date,Category,Amount,Description\n";
        const csvRows = expenses
            .map((exp) => {
                const dateStr = new Date(exp.date).toISOString().split("T")[0];
                return [
                    dateStr,
                    escapeCsvCell(exp.category),
                    exp.amount,
                    escapeCsvCell(exp.description),
                ].join(",");
            })
            .join("\n");

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", "attachment; filename=expenses.csv");
        res.send(csvHeader + csvRows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET SINGLE EXPENSE
router.get("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid expense ID" });
    }
    try {
        const expense = await Expense.findById(req.params.id);
        if (!expense) return res.status(404).json({ message: "Expense not found" });
        res.json(expense);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ADD EXPENSE
router.post("/", async (req, res) => {
    const { data, error } = parseExpensePayload(req.body);
    if (error) return res.status(400).json({ message: error });

    try {
        const expense = new Expense(data);
        const savedExpense = await expense.save();
        res.status(201).json(savedExpense);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// UPDATE EXPENSE
router.put("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid expense ID" });
    }
    const { data, error } = parseExpensePayload(req.body);
    if (error) return res.status(400).json({ message: error });

    try {
        const updatedExpense = await Expense.findByIdAndUpdate(req.params.id, data, {
            new: true,
            runValidators: true,
        });
        if (!updatedExpense) return res.status(404).json({ message: "Expense not found" });
        res.json(updatedExpense);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE EXPENSE
router.delete("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid expense ID" });
    }
    try {
        const removedExpense = await Expense.findByIdAndDelete(req.params.id);
        if (!removedExpense) return res.status(404).json({ message: "Expense not found" });
        res.json({ message: "Expense deleted", id: req.params.id });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

