import requests
from bs4 import BeautifulSoup
from pymongo import MongoClient
from datetime import datetime
import feedparser
import time
import hashlib
from urllib.parse import urljoin
from textblob import TextBlob

# --------------------
# MongoDB Connection
# --------------------
client = MongoClient(
    "mongodb+srv://news_user:NewsScraper%401104@news-aggregator-cluster.swwlrk2.mongodb.net/newsDB?retryWrites=true&w=majority"
)
db = client["newsDB"]
collection = db["articles"]

# --------------------
# Constants
# --------------------
HEADERS = {"User-Agent": "Mozilla/5.0"}
DEFAULT_IMAGE = "https://via.placeholder.com/400x250?text=News"

# --------------------
# Category Keywords
# --------------------
categories = {
    "Politics": [
        "politics", "government", "parliament", "election", "minister",
        "president", "policy", "diplomacy", "senate", "congress",
        "law", "governor", "cabinet", "vote", "campaign", "constitution",
        "foreign affairs", "defense", "geopolitics"
    ],

    "Economy": [
        "economy", "business", "finance", "market", "trade", "inflation",
        "stock", "investment", "bank", "gdp", "budget", "tax", "revenue",
        "company", "startup", "industry", "crypto", "bitcoin",
        "forex", "interest rate", "oil price", "economic"
    ],

    "Sports": [
        "sports", "cricket", "football", "soccer", "rugby",
        "match", "tournament", "league", "cup", "ipl",
        "fifa", "nba", "olympics", "tennis", "badminton",
        "championship", "goal", "score", "player", "coach"
    ],

    "Technology": [
        "technology", "tech", "ai", "artificial intelligence",
        "machine learning", "software", "hardware", "app",
        "startup", "cybersecurity", "robotics", "blockchain",
        "cloud", "data", "programming", "internet",
        "google", "apple", "microsoft", "tesla"
    ],

    "Health": [
        "health", "medical", "hospital", "doctor",
        "disease", "covid", "virus", "vaccine",
        "treatment", "mental health", "nutrition",
        "fitness", "wellness", "surgery", "medicine"
    ],

    "SriLanka": [
        "sri lanka", "colombo", "kandy", "galle",
        "mahinda", "ranil", "anura", "lankan",
        "ceylon", "sl", "island nation"
    ]
}

def assign_category(title, default_category="General"):
    title_lower = title.lower()

    scores = {}

    for category, keywords in categories.items():
        score = sum(1 for kw in keywords if kw in title_lower)
        if score > 0:
            scores[category] = score

    if scores:
        # return category with highest keyword match
        return max(scores, key=scores.get)

    return default_category

# --------------------
# Sentiment Analysis
# --------------------
def analyze_sentiment(text):
    analysis = TextBlob(text)
    polarity = analysis.sentiment.polarity

    if polarity > 0:
        return "positive"
    elif polarity < 0:
        return "negative"
    else:
        return "neutral"

# --------------------
# Unique ID
# --------------------
def generate_id(url):
    return hashlib.md5(url.encode()).hexdigest()

# --------------------
# Image Extraction
# --------------------
def extract_image(entry):
    link = entry.get("link", "")

    # media_content
    if hasattr(entry, "media_content"):
        for media in entry.media_content:
            if "url" in media:
                return media["url"]

    # media_thumbnail
    if hasattr(entry, "media_thumbnail"):
        for media in entry.media_thumbnail:
            if "url" in media:
                return media["url"]

    # enclosures
    if entry.get("enclosures"):
        for enc in entry.enclosures:
            if "href" in enc:
                return enc["href"]

    # summary image
    if entry.get("summary"):
        soup = BeautifulSoup(entry.summary, "html.parser")
        img = soup.find("img")
        if img:
            src = img.get("src") or img.get("data-src")
            if src:
                return urljoin(link, src)

    # OG image fallback
    try:
        res = requests.get(link, headers=HEADERS, timeout=3)
        soup = BeautifulSoup(res.text, "html.parser")

        og = soup.find("meta", property="og:image")
        if og and og.get("content"):
            return og.get("content")

    except:
        pass

    return DEFAULT_IMAGE

# --------------------
# Sources
# --------------------
sources = [
    {"name": "Ada Derana", "url": "https://www.adaderana.lk/rss.php", "base_category": "SriLanka"},
    {"name": "Daily Mirror", "url": "https://www.dailymirror.lk/rss", "base_category": "SriLanka"},
    {"name": "Colombo Gazette", "url": "https://colombogazette.com/feed", "base_category": "SriLanka"},
    {"name": "EconomyNext", "url": "https://economynext.com/feed", "base_category": "Economy"},

    {"name": "BBC", "url": "http://feeds.bbci.co.uk/news/rss.xml", "base_category": "General"},
    {"name": "Al Jazeera", "url": "https://www.aljazeera.com/xml/rss/all.xml", "base_category": "General"},
    {"name": "Reuters", "url": "https://www.reutersagency.com/feed/?best-topics=business-finance&post_type=best", "base_category": "Economy"},

    {"name": "TechCrunch", "url": "https://techcrunch.com/feed/", "base_category": "Technology"},
    {"name": "The Verge", "url": "https://www.theverge.com/rss/index.xml", "base_category": "Technology"},

    {"name": "ESPN", "url": "https://www.espn.com/espn/rss/news", "base_category": "Sports"},
    {"name": "Cricinfo", "url": "http://www.espncricinfo.com/rss/content/story/feeds/0.xml", "base_category": "Sports"},

    {"name": "Google News SL", "url": "https://news.google.com/rss/search?q=Sri+Lanka", "base_category": "SriLanka"},
]

# --------------------
# Scraper
# --------------------
def scrape_news():
    print("\n Scraping started...")

    for source in sources:
        print(f"🔹 {source['name']}")

        try:
            feed = feedparser.parse(source["url"])

            for entry in feed.entries[:15]:
                title = entry.get("title", "").strip()
                link = entry.get("link", "")

                if not title or not link:
                    continue

                unique_id = generate_id(link)

                if collection.count_documents({"_id": unique_id}, limit=1):
                    continue

                category = assign_category(title, source["base_category"])
                image = extract_image(entry)
                sentiment = analyze_sentiment(title)

                article = {
                    "_id": unique_id,
                    "title": title,
                    "url": link,
                    "source": source["name"],
                    "category": category,
                    "published_at": entry.get("published", str(datetime.utcnow())),
                    "summary": entry.get("summary", ""),
                    "image": image,
                    "sentiment": sentiment,
                    "scraped_at": datetime.utcnow(),
                }

                collection.insert_one(article)

        except Exception as e:
            print(f" Error: {e}")

    print(" Scraping completed!")

# --------------------
# Auto Run
# --------------------
if __name__ == "__main__":
    while True:
        scrape_news()
        print(" Waiting 10 minutes...\n")
        time.sleep(600)