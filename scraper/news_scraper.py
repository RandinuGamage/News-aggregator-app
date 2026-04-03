import requests
from bs4 import BeautifulSoup
from pymongo import MongoClient
from datetime import datetime
import feedparser
import time

# --------------------
# MongoDB Atlas Connection
# --------------------
client = MongoClient(
    "mongodb+srv://news_user:NewsScraper%401104@news-aggregator-cluster.swwlrk2.mongodb.net/newsDB?retryWrites=true&w=majority"
)
db = client["newsDB"]
collection = db["articles"]

# --------------------
# Category Keywords
# --------------------
categories = {
    "Politics": ["politics", "government", "parliament", "election", "minister", "president"],
    "Economy": ["economy", "business", "finance", "market", "trade", "inflation", "rupee"],
    "Sports": ["cricket", "rugby", "football", "match", "tournament", "sports"],
    "Technology": ["technology", "tech", "ai", "startup", "software", "it"],
    "Health": ["health", "hospital", "medical", "covid", "disease"]
}

# --------------------
# Category Function
# --------------------
def assign_category(title, default_category="General"):
    title_lower = title.lower()
    for category, keywords in categories.items():
        for kw in keywords:
            if kw in title_lower:
                return category
    return default_category

# --------------------
# News Sources
# --------------------
sources = [
    {
        "name": "HackerNews",
        "type": "html",
        "url": "https://news.ycombinator.com/",
        "selector": ".titleline a",
        "base_category": "Technology"
    },
    {
        "name": "Ada Derana",
        "type": "rss",
        "url": "https://www.adaderana.lk/rss.php",
        "base_category": "SriLanka"
    },
    {
        "name": "News.lk",
        "type": "rss",
        "url": "https://news.lk/news?format=feed",
        "base_category": "SriLanka"
    },
    {
        "name": "Lanka News Web",
        "type": "rss",
        "url": "https://lankanewsweb.net/feed",
        "base_category": "SriLanka"
    },
    {
        "name": "EconomyNext",
        "type": "rss",
        "url": "https://economynext.com/feed",
        "base_category": "Economy"
    }
]

# --------------------
# Scraping Function
# --------------------
def scrape_news():
    print("\n🚀 Starting scraping...")

    for source in sources:
        print(f"🔹 Processing {source['name']}...")

        try:
            # -------- RSS SOURCES --------
            if source["type"] == "rss":
                feed = feedparser.parse(source["url"])

                for entry in feed.entries:
                    title = entry.title
                    link = entry.link

                    if collection.find_one({"url": link}):
                        continue

                    keyword_category = assign_category(title)

                    final_category = (
                        keyword_category
                        if keyword_category != "General"
                        else source["base_category"]
                    )

                    article = {
                        "title": title,
                        "url": link,
                        "source": source["name"],
                        "category": final_category,
                        "published_at": datetime.utcnow(),
                        "summary": entry.get("summary", ""),
                        "sentiment": "neutral"
                    }

                    collection.insert_one(article)

                print(f"✅ RSS done for {source['name']}")

            # -------- HTML SOURCES --------
            else:
                response = requests.get(source["url"])
                response.raise_for_status()

                soup = BeautifulSoup(response.text, "html.parser")

                for item in soup.select(source["selector"]):
                    title = item.get_text().strip()
                    link = item.get("href")

                    if collection.find_one({"url": link}):
                        continue

                    keyword_category = assign_category(title)

                    final_category = (
                        keyword_category
                        if keyword_category != "General"
                        else source["base_category"]
                    )

                    article = {
                        "title": title,
                        "url": link,
                        "source": source["name"],
                        "category": final_category,
                        "published_at": datetime.utcnow(),
                        "summary": "",
                        "sentiment": "neutral"
                    }

                    collection.insert_one(article)

                print(f"✅ HTML done for {source['name']}")

        except Exception as e:
            print(f"❌ Error with {source['name']}: {e}")

    print("🎉 Scraping completed!")


# --------------------
# AUTO RUN EVERY 10 MINUTES
# --------------------
if __name__ == "__main__":
    while True:
        scrape_news()
        print("⏳ Waiting 10 minutes...\n")
        time.sleep(600)  # 600 seconds = 10 minutes