require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// ==========================
// MONGODB CONNECTION
// ==========================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Atlas connected!"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// ==========================
// SCHEMA
// ==========================
const ArticleSchema = new mongoose.Schema({
  _id: String,
  title: String,
  url: String,
  source: String,
  category: String,
  summary: String,
  image: String,
  published_at: String,
  scraped_at: { type: Date, default: Date.now },
  sentiment: { type: String, default: "neutral" }
});

// Indexes (⚠️ no _id index)
ArticleSchema.index({ category: 1 });
ArticleSchema.index({ scraped_at: -1 });
ArticleSchema.index({ source: 1 });

const Article = mongoose.model("Article", ArticleSchema);

// ==========================
// ROUTES
// ==========================

// 🔥 GET NEWS (Filter + Pagination)
app.get("/news", async (req, res) => {
  try {
    const { category, keyword, page = 1, limit = 20 } = req.query;

    let filter = {};

    if (category && category !== "All") {
      filter.category = category;
    }

    if (keyword) {
      filter.title = { $regex: keyword, $options: "i" };
    }

    const articles = await Article.find(filter)
      .sort({ scraped_at: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json(articles);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔥 LATEST NEWS
app.get("/latest", async (req, res) => {
  try {
    const articles = await Article.find({})
      .sort({ scraped_at: -1 })
      .limit(20);

    res.json(articles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔥 GET ALL CATEGORIES
app.get("/categories", async (req, res) => {
  try {
    const categories = await Article.distinct("category");
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔥 SEARCH
app.get("/search", async (req, res) => {
  try {
    const { q } = req.query;

    const articles = await Article.find({
      title: { $regex: q, $options: "i" }
    })
      .sort({ scraped_at: -1 })
      .limit(50);

    res.json(articles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// 📊 ANALYTICS ROUTES
// ==========================

// 📊 CATEGORY DISTRIBUTION
app.get("/analytics/categories", async (req, res) => {
  try {
    const { days = 1 } = req.query;

    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - parseInt(days));

    const data = await Article.aggregate([
      { $match: { scraped_at: { $gte: fromDate } } },
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          name: "$_id",
          value: "$count",
          _id: 0
        }
      }
    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 📈 TREND OVER TIME
app.get("/analytics/trend", async (req, res) => {
  try {
    const { days = 7 } = req.query;

    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - parseInt(days));

    const data = await Article.aggregate([
      { $match: { scraped_at: { $gte: fromDate } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$scraped_at"
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          date: "$_id",
          count: 1,
          _id: 0
        }
      }
    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🏆 TOP SOURCES
app.get("/analytics/sources", async (req, res) => {
  try {
    const { days = 1 } = req.query;

    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - parseInt(days));

    const data = await Article.aggregate([
      { $match: { scraped_at: { $gte: fromDate } } },
      {
        $group: {
          _id: "$source",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $project: {
          name: "$_id",
          value: "$count",
          _id: 0
        }
      }
    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ❤️ SENTIMENT ANALYTICS
app.get("/analytics/sentiment", async (req, res) => {
  try {
    const { days = 1 } = req.query;

    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - parseInt(days));

    const data = await Article.aggregate([
      { $match: { scraped_at: { $gte: fromDate } } },
      {
        $group: {
          _id: "$sentiment",
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          name: "$_id",
          value: "$count",
          _id: 0
        }
      }
    ]);

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// HEALTH CHECK
// ==========================
app.get("/", (req, res) => {
  res.send("📰 News Aggregator API is running!");
});

// ==========================
// START SERVER
// ==========================
app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
});