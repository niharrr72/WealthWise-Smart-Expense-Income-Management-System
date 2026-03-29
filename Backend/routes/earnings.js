const express = require("express");
const router = express.Router();
const Earning = require("../models/Earning");

// GET ALL EARNINGS
router.get("/", async (req, res) => {
    try {
        const earnings = await Earning.find().sort({ date: -1 });
        res.json(earnings);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ADD EARNING
router.post("/", async (req, res) => {
    const earning = new Earning({
        amount: req.body.amount,
        description: req.body.description || "",
        date: req.body.date || new Date(),
    });

    try {
        const savedEarning = await earning.save();
        res.status(201).json(savedEarning);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE EARNING
router.delete("/:id", async (req, res) => {
    try {
        const removedEarning = await Earning.findByIdAndDelete(req.params.id);
        if (!removedEarning) return res.status(404).json({ message: "Earning not found" });
        res.json({ message: "Earning deleted", id: req.params.id });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// UPDATE EARNING
router.put("/:id", async (req, res) => {
    try {
        const updatedEarning = await Earning.findByIdAndUpdate(
            req.params.id,
            { amount: req.body.amount, description: req.body.description, date: req.body.date },
            { new: true }
        );
        if (!updatedEarning) return res.status(404).json({ message: "Earning not found" });
        res.json(updatedEarning);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;
