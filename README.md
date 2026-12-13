# קלוד בקליק — klod.ez-commerce.net

Independent Hebrew site about Claude / Claude Code for businesses and e-commerce sellers (by EZ-Commerce, not affiliated with Anthropic).

- `node build.js` → static site in `docs/` (GitHub Pages, main:/docs, CNAME klod.ez-commerce.net; DNS CNAME at Wix → hocmaa-lang.github.io)
- `node tools/verify.js` → requirements test; must print ALL PASS before any push
- `content/guides/*.md` → `/<slug>/` · `content/posts/*.md` → `/blog/<slug>/` (posts dated in the future stay hidden until their date)
- Daily post: a cloud task at 06:00 Asia/Jerusalem follows `content/WRITING_GUIDE.md`, `content/facts.md`, `content/queue.json`
- Lead form → FormSubmit → owner inbox
