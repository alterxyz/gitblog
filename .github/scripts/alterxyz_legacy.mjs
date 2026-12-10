// alterxyz: keep the addresses of the old Zola site working after the move to
// Astro. Run after the Astro build. Usage:
//   node .github/scripts/alterxyz_legacy.mjs [output] [base-url]
//
// GitHub Pages cannot send HTTP redirects, so each old address gets a small
// page with a canonical link, a meta refresh and a script that keeps the
// #anchor (old pinyin heading ids are mapped to the new ones). The old
// per-tag feeds are rebuilt from rss.xml. site/legacy.json lists the old
// addresses; alterxyz_verify.mjs checks that every one of them still works.
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";

const rootDir = process.argv[2] ?? "output";
const baseURL = (process.argv[3] ?? "https://blog.alterxyz.com").replace(/\/+$/, "");
const distDir = join(rootDir, "dist");
const legacy = JSON.parse(
  await readFile(new URL("../../site/legacy.json", import.meta.url), "utf8"),
);

const exists = path => stat(path).then(() => true, () => false);
const escapeHTML = text =>
  text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const decodeHTML = text =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

function redirectPage(targetPath, anchors = {}) {
  const target = `${baseURL}${targetPath}`;
  const script = `(function(){var m=${JSON.stringify(anchors).replace(/</g, "\\u003c")};var h=location.hash.slice(1);try{h=decodeURIComponent(h)}catch(e){}location.replace(${JSON.stringify(target)}+(h?"#"+encodeURIComponent(m[h]||h):""))})();`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>已搬到新地址</title>
  <link rel="canonical" href="${escapeHTML(target)}">
  <meta name="robots" content="noindex">
  <script>${script}</script>
  <meta http-equiv="refresh" content="0; url=${escapeHTML(target)}">
</head>
<body>
  <p>本页已搬到 <a href="${escapeHTML(target)}">${escapeHTML(target)}</a>。</p>
</body>
</html>
`;
}

async function writeRedirect(oldPath, targetPath, anchors) {
  if (!(await exists(join(distDir, targetPath, "index.html")))) {
    throw new Error(`Redirect target ${targetPath} for ${oldPath} was not built`);
  }
  const file = join(distDir, oldPath, "index.html");
  if (await exists(file)) {
    throw new Error(`Refusing to overwrite the built page ${oldPath}`);
  }
  await mkdir(join(distDir, oldPath), { recursive: true });
  await writeFile(file, redirectPage(targetPath, anchors));
}

// Astro turns straight quotes, -- and ... into typographic ones; Zola did not.
const plain = text =>
  text
    .replace(/[\u201c\u201d\u201e]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/-+/g, "-")
    .replace(/\s+/g, " ")
    .trim();

// Heading ids in a built post, in page order, with their visible text.
async function headings(postDir) {
  const html = await readFile(join(postDir, "index.html"), "utf8");
  const article = html.split('id="article"')[1] ?? html;
  return [...article.matchAll(/<h([1-6])\b[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)]
    .map(([, , id, inner]) => ({
      id: decodeHTML(id),
      text: plain(
        decodeHTML(
          inner
            .replace(/<a\b[^>]*heading-link[\s\S]*?<\/a>/g, "")
            .replace(/<[^>]+>/g, ""),
        ),
      ),
    }));
}

// 1. /issue-N/ -> /posts/issue-N/ for every post, with old anchors mapped.
let posts = 0;
let mappedAnchors = 0;
for (const entry of await readdir(join(distDir, "posts"), { withFileTypes: true })) {
  const number = entry.isDirectory() && entry.name.match(/^issue-(\d+)$/)?.[1];
  if (!number) continue;
  const anchors = {};
  const oldHeadings = legacy.anchors[number] ?? [];
  if (oldHeadings.length) {
    const unused = await headings(join(distDir, "posts", entry.name));
    for (const [oldId, text] of oldHeadings) {
      const index = unused.findIndex(h => h.text === plain(text));
      if (index < 0) continue;
      anchors[oldId] = unused[index].id;
      unused.splice(index, 1);
      mappedAnchors += 1;
    }
  }
  await writeRedirect(`/issue-${number}/`, `/posts/issue-${number}/`, anchors);
  posts += 1;
}

// 2. Old tag pages whose slug changed, and other old pages.
for (const [slug, name] of Object.entries(legacy.tags)) {
  const newPath = `/tags/${name.toLowerCase()}/`;
  if (newPath === `/tags/${slug}/`) continue;
  await writeRedirect(`/tags/${slug}/`, newPath);
}
for (const [oldPath, newPath] of Object.entries(legacy.pages)) {
  await writeRedirect(oldPath, newPath);
}

// 3. Old per-tag feeds, rebuilt from rss.xml and the posts' tags.
const rss = await readFile(join(distDir, "rss.xml"), "utf8");
const [head, ...rest] = rss.split("<item>");
const tail = rest.length ? rest[rest.length - 1].slice(rest[rest.length - 1].indexOf("</item>") + 7) : "";
const items = rest.map(part => `<item>${part.slice(0, part.indexOf("</item>"))}</item>`);
const postTags = new Map();
const postsDir = join(rootDir, "src/content/posts");
for (const name of await readdir(postsDir)) {
  const number = name.match(/^issue-(\d+)\.md$/)?.[1];
  if (!number) continue;
  const tagsLine = (await readFile(join(postsDir, name), "utf8")).match(/^tags: (.*)$/m)?.[1];
  postTags.set(number, tagsLine ? JSON.parse(tagsLine) : []);
}
for (const [slug, name] of Object.entries(legacy.tags)) {
  const selected = items.filter(item => {
    const number = item.match(/<link>[^<]*\/posts\/issue-(\d+)\/<\/link>/)?.[1];
    return number && (postTags.get(number) ?? []).includes(name);
  });
  if (selected.length === 0) {
    throw new Error(`No posts found for the old tag feed /tags/${slug}/rss.xml`);
  }
  const feed = head.replace(
    /<title>([^<]*)<\/title>/,
    (_, title) => `<title>${title} - ${escapeHTML(name)}</title>`,
  ) + selected.join("") + tail;
  await mkdir(join(distDir, "tags", slug), { recursive: true });
  await writeFile(join(distDir, "tags", slug, "rss.xml"), feed);
}

console.log(
  `alterxyz: ${posts} post redirects (${mappedAnchors} old anchors mapped), ` +
    `${Object.keys(legacy.pages).length} page redirects, ` +
    `${Object.keys(legacy.tags).length} tag feeds`,
);
