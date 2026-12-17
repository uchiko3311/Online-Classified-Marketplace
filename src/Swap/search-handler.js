const MAX_QUERY_LENGTH = 300;
const ALLOWED_TABS = new Set(["all", "photos", "news"]);

function send(res, status, body) {
  if (typeof res.status === "function") {
    return res.status(status).json(body);
  }
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

async function getBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 8192) throw new Error("body_too_large");
  }
  return raw ? JSON.parse(raw) : {};
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default async function searchHandler(req, res) {
  if (req.method !== "POST") {
    res.setHeader?.("Allow", "POST");
    return send(res, 405, { code: "method_not_allowed", message: "Use POST to search." });
  }

  let body;
  try {
    body = await getBody(req);
  } catch {
    return send(res, 400, { code: "invalid_request", message: "The search request could not be read." });
  }

  const query = typeof body.query === "string" ? body.query.trim().slice(0, MAX_QUERY_LENGTH) : "";
  const tab = typeof body.tab === "string" ? body.tab : "all";
  const expanded = body.expanded === true;
  if (!query || !ALLOWED_TABS.has(tab)) {
    return send(res, 400, { code: "invalid_request", message: "Enter a search and choose a supported category." });
  }

  const apiKey = req.tavilyApiKey || process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return send(res, 503, { code: "missing_key", message: "Search is not connected yet. Add TAVILY_API_KEY to enable live results." });
  }

  const payload = {
    query,
    search_depth: "basic",
    max_results: expanded ? 20 : 10,
    include_answer: false,
    include_favicon: true,
    include_images: tab === "photos",
    include_image_descriptions: tab === "photos",
    topic: tab === "news" ? "news" : "general",
  };

  let upstream;
  try {
    upstream = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return send(res, 502, { code: "provider_unavailable", message: "The search provider could not be reached. Please try again." });
  }

  let data;
  try {
    data = await upstream.json();
  } catch {
    return send(res, 502, { code: "provider_error", message: "The search provider returned an unreadable response." });
  }

  if (!upstream.ok) {
    if ([402, 429, 432].includes(upstream.status)) {
      return send(res, 429, { code: "quota_exhausted", message: "The search provider's free monthly quota or rate limit has been reached. Search will resume when the limit resets." });
    }
    if (upstream.status === 401 || upstream.status === 403) {
      return send(res, 502, { code: "provider_configuration", message: "The search provider rejected the configured key. Check the Tavily key in your project settings." });
    }
    return send(res, 502, { code: "provider_error", message: "The search provider could not complete this request. Please try again." });
  }

  if (tab === "photos") {
    const images = Array.isArray(data.images) ? data.images.flatMap((image) => {
      const url = safeHttpUrl(image?.url);
      if (!url) return [];
      return [{ url, title: typeof image.description === "string" && image.description.trim() ? image.description.trim() : "Image search result" }];
    }) : [];
    return send(res, 200, { results: images, count: images.length, hasMore: images.length >= payload.max_results, category: "photos" });
  }

  const results = Array.isArray(data.results) ? data.results.flatMap((item) => {
    const url = safeHttpUrl(item?.url);
    if (!url || typeof item.title !== "string") return [];
    const image = Array.isArray(item.images) ? item.images.map((entry) => safeHttpUrl(entry?.url)).find(Boolean) : null;
    return [{
      title: item.title.slice(0, 500),
      url,
      description: typeof item.content === "string" ? item.content.slice(0, 1400) : "",
      image,
      favicon: safeHttpUrl(item.favicon),
      publishedDate: typeof item.published_date === "string" ? item.published_date : null,
    }];
  }) : [];
  return send(res, 200, { results, count: results.length, hasMore: results.length >= payload.max_results, category: tab });
}
