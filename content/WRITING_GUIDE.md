# Writing guide — קלוד בקליק daily post

Read this, `content/facts.md` and `content/queue.json` before writing. One post per run.

## Pick the topic
Take the FIRST topic in `queue.json` whose `slug` has no file in `content/posts/`. Write `content/posts/<slug>.md`.

## Weekly pillar guide (separate task, once a week)
Take the FIRST entry in `content/guides-queue.json` whose `slug` has no file in `content/guides/`. Write `content/guides/<slug>.md` with the same front matter as content/guides/claude-code.md: title, seoTitle, cardTitle, label, slug, order (the next number), date, description, keyword, about, faq. A pillar guide is the deepest page on the site for its keyword:
- at least 2,500 words (aim 3,000–4,000), at least 3 official-source links, and a table of contents made of clear `##` sections
- a full worked example, a troubleshooting table, a safety/limits section and a first-day checklist
- 5 FAQ that match real searches
- link to 2–4 related posts or guides that exist, and add a link to the new guide from 1–2 older posts or guides where it fits naturally (editing content/ only)
- the homepage "בקרוב" cards update automatically from the queue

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
- At least 900 words (aim 1,100–1,600), at least 3 FAQ, at least 4 `##` sections, at least 1 link to an official source (code.claude.com / docs.claude.com / support.claude.com / claude.com / anthropic.com), at least 1 internal link, at least 1 code block. `##`/`###` only (no `#`), no HTML. Allowed: lists, tables, **bold**, links, `inline code`, ``` fences (with a language label: bash / powershell / text).
- No "N+ מילה" (RTL flips it): write "יותר מ-N".
- Banned words: מובטח, הכי טוב בעולם, LATI, M19, Ruthie.
- Do NOT add a course CTA. The build adds it at the end automatically. You may link internally: /claude-code/, /guides/, /workshops/.

## Quality bar (Dvir: "the guides must be written at a high level")
The reader must finish able to DO something they could not do before. Generic AI filler is a failure even if verify passes.
- **Lead with the answer** in the callout, then go deeper than the top Google results. Before writing, WebSearch the keyword, see what already ranks, and cover what those pages miss.
- **A worked example is mandatory**: a real end-to-end mini-task for a business or e-commerce seller. Give the exact prompts in code blocks, say what Claude will do, and say how to check the result.
- **Specifics, not adjectives**: exact menu names, commands, settings and file names, verified in the official docs today. No "powerful", "revolutionary", "game-changer", "in the modern world".
- **One troubleshooting or "common mistakes" block** (table or list) with real fixes from the docs.
- **Honest limits**: say what the feature cannot do, or when to use something else.
- **Hebrew editing**: short sentences, no translated-English phrasing, consistent terms (קלוד / קלוד קוד / פרויקט / ארטיפקט), correct RTL around English terms.
- **Self-review before saving**: reread as a demanding editor and fix what you find:
  - Does each section answer a question a real reader would ask?
  - Delete any sentence that could appear in any article on any topic.
  - Does every factual claim have a source you opened today?
  - Does the worked example actually work as written?
- Model for depth and structure: /claude-code/ (content/guides/claude-code.md).

## Voice
- Hebrew, plain and practical, aimed at a business owner or e-commerce seller who isn't a programmer. Write "קלוד" / "קלוד קוד" in Hebrew, with the English name once in brackets.
- First person (Dvir) only for experience that appears in facts.md (daily work with Claude Code, the AMAFEST talk, e-commerce). Otherwise neutral.
- Every post includes at least one real, copyable example: a prompt or a command, in a code block.
- Short paragraphs, practical subheadings, a table if it helps.

## Before saving
Run `node build.js && node tools/verify.js`. Push only if ALL PASS. If something fails, fix it. If you can't fix it, don't push, and report the failure.

## Traps found in the Dec-2026 fact-check (avoid them)
- **Quantifiers.** Don't write "כל" or "תמיד" when the doc says "most" or "by default". Examples: manual mode asks before *most* actions, and Homebrew/WinGet don't auto-update *by default*.
- **Commands.** Look up every slash command in https://code.claude.com/docs/en/commands.md today. Plan usage is `/usage`. `/status` shows the account, not the remaining quota.
- **Defaults change.** New terminal sessions start in auto mode (v2.1.283+). At plan approval, "Yes, and use auto mode" is the FIRST option. Tell beginners to choose "Yes, manually approve edits".
- **Your own examples must obey your own rules.** No claim in the sample output unless it is in the sample facts. Recount every character and byte count with node.
- **RTL.** In Hebrew text and Hebrew code blocks, write ranges as "בין 10 ל-20" or "10 עד 20", never with an en dash.
- **Help-center URLs move.** Check every link with curl right before publishing.
- **Local vs cloud.** claude.ai/code runs in the cloud on a GitHub repo, not on local files. The Desktop app's Code tab works on local files.
- **Windows Desktop may be in OneDrive.** Use `[Environment]::GetFolderPath('Desktop')`.
