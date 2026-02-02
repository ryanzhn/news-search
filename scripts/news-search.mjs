#!/usr/bin/env node
/**
 * News Search - Multi-source news search for Clawdbot
 */

const RSS_FEEDS = {
  'reuters': 'https://www.reutersagency.com/feed/',
  'bbc': 'http://feeds.bbci.co.uk/news/rss.xml',
  'cnn': 'http://rss.cnn.com/rss/edition.rss',
  'wsj': 'https://feeds.a.dj.com/rss/RSSWorldNews.xml',
  'bloomberg': 'https://feeds.bloomberg.com/markets/news.rss',
  'marketwatch': 'https://feeds.marketwatch.com/marketwatch/marketnewsrss.xml',
  'yahoofinance': 'https://feeds.finance.yahoo.com/rss/2.0/headline',
};

async function fetchUrl(url, timeout = 10000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return await res.text();
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const result = { command: 'all', query: '', limit: 5 };
  let i = 0;
  while (i < args.length) {
    if (['twitter', 'rss', 'web', 'all'].includes(args[i])) result.command = args[i];
    else if (args[i] === '--limit' || args[i] === '-n') result.limit = parseInt(args[++i]) || 5;
    else if (!args[i].startsWith('--')) result.query = args[i];
    i++;
  }
  return result;
}

function outputJson(data) {
  console.log(JSON.stringify(data, null, 2));
}

async function searchWebBrave(query, limit) {
  try {
    const apiKey = process.env.BRAVE_API_KEY || 'BSAMBbHezyYP5MuMUWLdBfmJH8n7sGI';
    const res = await fetch(`https://api.search.brave.com/res/v1/news/search?q=${encodeURIComponent(query)}&count=${limit}`, {
      headers: { 'Accept': 'application/json', 'X-Subscription-Token': apiKey }
    });
    const data = await res.json();
    return (data.results || []).slice(0, limit).map(r => ({
      type: 'web', title: r.title || r.name, url: r.url, description: r.description || ''
    }));
  } catch (e) { return [{ type: 'error', message: e.message }]; }
}

async function searchTwitter(query, limit) {
  try {
    const { spawn } = await import('child_process');
    const proc = spawn('bird', ['search', query, '-n', String(limit), '--plain']);
    let stdout = '';
    proc.stdout.on('data', d => stdout += d);
    await new Promise((resolve, reject) => {
      proc.on('close', code => code === 0 ? resolve() : reject());
    });
    
    const results = [];
    for (const line of stdout.split('\n').filter(l => l.trim())) {
      if (line.includes('http')) {
        const urlMatch = line.match(/https?:\/\/[^\s]+/);
        const text = line.replace(/https?:\/\/[^\s]+/g, '').trim();
        if (urlMatch) results.push({ type: 'twitter', title: text.substring(0, 150), url: urlMatch[0] });
      }
    }
    return results.slice(0, limit);
  } catch (e) { return [{ type: 'error', message: e.message }]; }
}

async function searchRSS(query, limit) {
  const results = [];
  const itemRegex = /<item[^>]*>([\s\S]*?)<\/item>/gi;
  const titleRegex = /<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([^<]+)<\/title>/i;
  const linkRegex = /<link>([^<]+)<\/link>/i;
  
  for (const [name, url] of Object.entries(RSS_FEEDS)) {
    try {
      const output = await fetchUrl(url);
      let match;
      while ((match = itemRegex.exec(output)) !== null && results.length < limit * 5) {
        const item = match[1];
        const titleMatch = item.match(titleRegex);
        const linkMatch = item.match(linkRegex);
        if (titleMatch && linkMatch) {
          const title = (titleMatch[1] || titleMatch[2]).trim();
          const queryLower = query.toLowerCase();
          const hasMatch = !query || queryLower.split(/\s+/).some(k => title.toLowerCase().includes(k));
          if (hasMatch) results.push({ type: 'rss', source: name, title, url: linkMatch[1].trim() });
        }
      }
    } catch (e) { /* skip */ }
  }
  return results.slice(0, limit);
}

async function main() {
  const args = parseArgs();
  if (!args.query) {
    outputJson({ ok: false, error: 'Query required' });
    process.exit(1);
  }
  
  let results = [];
  switch (args.command) {
    case 'twitter': results = await searchTwitter(args.query, args.limit); break;
    case 'rss': results = await searchRSS(args.query, args.limit); break;
    case 'web': results = await searchWebBrave(args.query, args.limit); break;
    default:
      const [twitter, rss, web] = await Promise.all([
        searchTwitter(args.query, Math.ceil(args.limit / 3)),
        searchRSS(args.query, Math.ceil(args.limit / 3)),
        searchWebBrave(args.query, Math.ceil(args.limit / 3))
      ]);
      results = [...twitter, ...rss, ...web].slice(0, args.limit);
  }
  
  outputJson({ ok: true, count: results.length, results });
}

main().catch(e => { outputJson({ ok: false, error: e.message }); process.exit(1); });
