# Writing guide — קלוד בקליק daily post

Read this, `content/facts.md` and `content/queue.json` before writing. One post per run.

## Pick the topic
Take the FIRST topic in `queue.json` whose `slug` has no file in `content/posts/`. Write `content/posts/<slug>.md`.

## Facts discipline (most important)
- Every claim about Claude, Claude Code, Anthropic, plans or features must be checked TODAY against the official docs (code.claude.com/docs, support.claude.com, docs.claude.com, anthropic.com/news). If you can't verify it, don't write it.
- Never state prices of Claude plans, the API or the course. Prices change. Write "לפי עמוד המחירים הרשמי" and link https://claude.com/pricing.
- Claims about Dvir only from `facts.md`. Never invent testimonials, quotes, numbers, clients or results.
- The site is independent: never imply it is affiliated with Anthropic, never write "רשמי של Anthropic". No logos.
- Search-volume numbers only from the research, which is Keyword Planner IL, Nov-2026: קלוד 301K/month, קלוד קוד 40.5K. Otherwise none.

## Format (tools/verify.js enforces it, so the build fails if it's broken)
File = JSON front matter between `---` lines, then markdown:
```
---
{
  "title": "<contains keyword exactly>",
  "slug": "<latin-lowercase-hyphen, same as queue>",
  "date": "<today YYYY-MM-DD, Asia/Jerusalem>",
  "description": "<70–165 chars, Hebrew>",
  "keyword": "<the queue keyword>",
  "category": "<queue category>",
  "faq": [{"q":"…","a":"…"}, {"q":"…","a":"…"}, {"q":"…","a":"…"}]
}
---
> <the direct answer to the search in 2–3 sentences, contains the keyword>

<paragraph>

## <H2 that contains the keyword>
…
```
- Open with a `> ` callout that answers the search directly (for Google and for AI answers), with the keyword.
- Keyword in the title, the first two paragraphs and at least one `##` heading.
- At least 700 words, at least 3 FAQ. `##`/`###` only (no `#`), no HTML. Allowed: lists, tables, **bold**, links, `inline code`, ``` fences (with a language label: bash / powershell / text).
- No "N+ מילה" (RTL flips it): write "יותר מ-N".
- Banned words: מובטח, הכי טוב בעולם, LATI, M19, Ruthie.
- Do NOT add a course CTA. The build adds it at the end automatically. You may link internally: /claude-code/, /guides/, /workshops/.

## Voice
- Hebrew, plain and practical, aimed at a business owner or e-commerce seller who isn't a programmer. Write "קלוד" / "קלוד קוד" in Hebrew, with the English name once in brackets.
- First person (Dvir) only for experience that appears in facts.md (daily work with Claude Code, the AMAFEST talk, e-commerce). Otherwise neutral.
- Every post includes at least one real, copyable example: a prompt or a command, in a code block.
- Short paragraphs, practical subheadings, a table if it helps.

## Before saving
Run `node build.js && node tools/verify.js`. Push only if ALL PASS. If something fails, fix it. If you can't fix it, don't push, and report the failure.
