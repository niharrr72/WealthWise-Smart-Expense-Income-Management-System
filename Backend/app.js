require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const expenseRoutes = require("./routes/expenses");
const earningRoutes = require("./routes/earnings");

const app = express();

// Middleware - allow all origins for production (Vercel frontend)
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());

const isDbConnected = () => mongoose.connection.readyState === 1;

// Fail fast with 503 when MongoDB is disconnected instead of hanging on Mongoose buffering
const requireDb = (req, res, next) => {
  if (!isDbConnected()) {
    return res.status(503).json({
      message: "Database is not connected. Please verify MONGO_URI and MongoDB network access.",
    });
  }
  next();
};

// Health check routes
app.get("/", (req, res) => {
  res.json({
    message: "WealthWise API is running!",
    database: isDbConnected() ? "connected" : "disconnected",
  });
});

app.get("/api/health", (req, res) => {
  const connected = isDbConnected();
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "error",
    database: connected ? "connected" : "disconnected",
  });
});

// Routes
app.use("/api/auth", requireDb, authRoutes);
app.use("/api/expenses", requireDb, expenseRoutes);
app.use("/api/earnings", requireDb, earningRoutes);

// MongoDB Connection with retry
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error("MONGO_URI environment variable is not set!");
    return;
  }

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log("MongoDB Connected!");
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    setTimeout(connectDB, 15000);
  }
};

connectDB();

// Start Server - use PORT from environment (required by Render)
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
