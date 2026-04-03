// server.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// --------------------
// MongoDB Atlas Connection
// --------------------
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Atlas connected!"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// --------------------
// Mongoose Schema & Model
// --------------------
const ArticleSchema = new mongoose.Schema({
  title: String,
  url: String,
  source: String,
  category: String,
  summary: String,
  published_at: { type: Date, default: Date.now },
  sentiment: { type: String, default: "neutral" }
});

const Article = mongoose.model("Article", ArticleSchema);

// --------------------
// Routes
// --------------------

// Get all news
app.get("/news", async (req, res) => {
  try {
    const { category, keyword } = req.query;

    let query = {};

    if (category) query.category = category;
    if (keyword) query.title = { $regex: keyword, $options: "i" };

    const articles = await Article.find(query).sort({ published_at: -1 });
    res.json(articles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health check
app.get("/", (req, res) => {
  res.send("📰 News Aggregator API is running!");
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});