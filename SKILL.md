---
name: news-search
description: >-
  Search news from multiple sources (Twitter/X, RSS feeds, web search).
  Use for finding market information, sentiment, and relevant articles.
  Returns results for you to read - no AI summarization.
metadata: {"clawdbot":{"emoji":"📰","requires":{"bins":["bird","python3"]}}}
---

# News Search

Search news and market information from multiple sources.

## What this skill is for

- Finding market news and sentiment
- Searching for stock-related discussions
- Browsing recent news articles
- Tracking trending topics

## Hard rules

- **Read-only only.** Never posts or interacts.
- Return links so user can read the full article.
- Combine multiple sources for better coverage.

## Output format

All commands print JSON to stdout.

- Success: `{ "ok": true, "results": [...] }`
- Failure: `{ "ok": false, "error": "..." }`

## Commands

### 1) Search Twitter/X

```bash
node {baseDir}/scripts/news-search.mjs twitter "<query>" --limit 10
```

### 2) Search RSS feeds

```bash
node {baseDir}/scripts/news-search.mjs rss "<query>" --limit 10
```

### 3) Web search

```bash
node {baseDir}/scripts/news-search.mjs web "<query>" --limit 10
```

### 4) All sources (default)

```bash
node {baseDir}/scripts/news-search.mjs all "stock market today" --limit 5
```

## Suggested sources

| Source | Best for |
|--------|----------|
| Twitter/X | Real-time sentiment, trader discussions |
| RSS (BBC/CNN/Reuters/WSJ) | Mainstream news |
| Web search | General topics |

## Example

```bash
# Search market news
node scripts/news-search.mjs all "stock market today" --limit 5

# Search for specific stock
node scripts/news-search.mjs twitter "SE TSLA NVDA" --limit 10

# Search financial news
node scripts/news-search.mjs rss "Federal Reserve" --limit 5
```

## Troubleshooting

- Twitter rate limits: try reducing `--limit`
- RSS failures: check feed URLs are valid
- Web search issues: Brave API may have limits
