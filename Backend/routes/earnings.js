const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Earning = require("../models/Earning");

function parseEarningPayload(body) {
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
        return { error: "Amount must be a positive number" };
    }

    const date = body.date ? new Date(body.date) : new Date();
    if (Number.isNaN(date.getTime())) {
        return { error: "Invalid date" };
    }

    return {
        data: {
            amount,
            description: typeof body.description === "string" ? body.description.trim() : "",
            date,
        },
    };
}

// GET ALL EARNINGS
router.get("/", async (req, res) => {
    try {
        const earnings = await Earning.find().sort({ date: -1, createdAt: -1 });
        res.json(earnings);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ADD EARNING
router.post("/", async (req, res) => {
    const { data, error } = parseEarningPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    try {
        const earning = new Earning(data);
        const savedEarning = await earning.save();
        res.status(201).json(savedEarning);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// DELETE EARNING
router.delete("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid earning ID" });
    }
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
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid earning ID" });
    }
    const { data, error } = parseEarningPayload(req.body);
    if (error) return res.status(400).json({ message: error });

    try {
        const updatedEarning = await Earning.findByIdAndUpdate(req.params.id, data, {
            new: true,
            runValidators: true,
        });
        if (!updatedEarning) return res.status(404).json({ message: "Earning not found" });
        res.json(updatedEarning);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;
