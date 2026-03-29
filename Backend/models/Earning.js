const mongoose = require("mongoose");

const earningSchema = new mongoose.Schema(
    {
        amount: { type: Number, required: true },
        description: { type: String, default: "" },
        date: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Earning", earningSchema);
