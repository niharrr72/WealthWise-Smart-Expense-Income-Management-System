const express = require("express");
const router = express.Router();
const Expense = require("../models/Expense");

// GET ALL EXPENSES
router.get("/", async (req, res) => {
    try {
        const expenses = await Expense.find().sort({ date: -1 });
        res.json(expenses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET SINGLE EXPENSE
router.get("/:id", async (req, res) => {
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
    const expense = new Expense({
        amount: req.body.amount,
        category: req.body.category,
        description: req.body.description || "",
        date: req.body.date || new Date(),
    });

    try {
        const savedExpense = await expense.save();
        res.status(201).json(savedExpense);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// UPDATE EXPENSE
router.put("/:id", async (req, res) => {
    try {
        const updatedExpense = await Expense.findByIdAndUpdate(
            req.params.id,
            {
                amount: req.body.amount,
                category: req.body.category,
                description: req.body.description,
                date: req.body.date,
            },
            { new: true }
        );
        if (!updatedExpense) return res.status(404).json({ message: "Expense not found" });
        res.json(updatedExpense);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE EXPENSE
router.delete("/:id", async (req, res) => {
    try {
        const removedExpense = await Expense.findByIdAndDelete(req.params.id);
        if (!removedExpense) return res.status(404).json({ message: "Expense not found" });
        res.json({ message: "Expense deleted", id: req.params.id });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// EXPORT TO CSV
router.get("/export/csv", async (req, res) => {
    try {
        const expenses = await Expense.find().sort({ date: -1 });
        const csvHeader = "Date,Category,Amount,Description\n";
        const csvRows = expenses.map(exp =>
            `${new Date(exp.date).toLocaleDateString()},${exp.category},${exp.amount},"${exp.description || ""}"`
        ).join("\n");

        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=expenses.csv");
        res.send(csvHeader + csvRows);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

