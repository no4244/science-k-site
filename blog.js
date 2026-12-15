// Vercel 서버리스 함수: 네이버 블로그 RSS를 읽어 최근 글 목록을 JSON으로 돌려줍니다.
const RSS_URL = "https://rss.blog.naver.com/science-k.xml";

function pick(block, tag) {
  const m = block.match(new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">"));
  if (!m) return "";
  return m[1].replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "").trim();
}

function parse(xml, limit) {
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(xml)) && items.length < limit) {
    const b = m[1];
    const desc = pick(b, "description");
    const img = desc.match(/<img[^>]+src="([^"]+)"/);
    const text = desc.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    items.push({
      title: pick(b, "title"),
      link: pick(b, "guid") || pick(b, "link").split("?")[0],
      date: pick(b, "pubDate"),
      category: pick(b, "category"),
      summary: text.slice(0, 90),
      image: img ? img[1] : ""
    });
  }
  return items;
}

module.exports = async (req, res) => {
  try {
    const r = await fetch(RSS_URL, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) throw new Error("rss " + r.status);
    const items = parse(await r.text(), 6);
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=3600");
    res.status(200).json({ items });
  } catch (e) {
    res.setHeader("Cache-Control", "s-maxage=60");
    res.status(200).json({ items: [] });
  }
};
module.exports.parse = parse;
