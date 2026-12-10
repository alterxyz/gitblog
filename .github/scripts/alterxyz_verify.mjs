// alterxyz: check a built site before it is published. Usage:
//   node .github/scripts/alterxyz_verify.mjs [dist] [base-url]
//
// 1. Every address of the old Zola site (site/legacy.json) is either a page
//    or a redirect to a page that exists.
// 2. rss.xml lists every post, each linking to /posts/issue-N/.
// 3. The friends and artifacts pages exist, and none of upstream's personal
//    links or text is left in the site's own parts (the friends page may
//    name upstream's blog; posts may mention anything).
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const distDir = process.argv[2] ?? "output/dist";
const baseURL = (process.argv[3] ?? "https://blog.alterxyz.com").replace(/\/+$/, "");
const legacy = JSON.parse(
  await readFile(new URL("../../site/legacy.json", import.meta.url), "utf8"),
);

const failures = [];
const fail = message => failures.push(message);
const fileFor = path => join(distDir, path.endsWith("/") ? `${path}index.html` : path);
const read = path => readFile(fileFor(path), "utf8").catch(() => null);
const isFile = path => stat(fileFor(path)).then(s => s.isFile(), () => false);
const redirectTarget = html =>
  html.match(/<meta http-equiv="refresh" content="0; url=([^"]+)">/)?.[1]
    ?.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));

// 1. Old addresses.
const oldPaths = [...new Set([...legacy.sitemap, ...legacy.extra, ...Object.keys(legacy.pages)])];
const report = [];
for (const path of oldPaths) {
  const html = await read(path);
  if (html === null) {
    fail(`${path}: missing`);
    continue;
  }
  const target = path.endsWith(".xml") ? null : redirectTarget(html);
  if (!target) {
    report.push(`${path} -> page`);
    continue;
  }
  report.push(`${path} -> ${target}`);
  if (!target.startsWith(`${baseURL}/`)) {
    if (path !== "/artifacts/") fail(`${path}: redirects off the site to ${target}`);
    continue;
  }
  const targetPath = decodeURI(target.slice(baseURL.length));
  const targetHTML = await read(targetPath);
  if (targetHTML === null) fail(`${path}: redirect target ${targetPath} is missing`);
  else if (redirectTarget(targetHTML)) fail(`${path}: redirect target ${targetPath} redirects again`);
  const issue = path.match(/^\/issue-(\d+)\/$/)?.[1];
  if (issue && targetPath !== `/posts/issue-${issue}/`) {
    fail(`${path}: redirects to ${targetPath}, not /posts/issue-${issue}/`);
  }
}

// 2. RSS.
const posts = (await readdir(join(distDir, "posts"))).filter(n => /^issue-\d+$/.test(n));
const rss = (await read("/rss.xml")) ?? "";
const links = [...rss.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map(m => m[1]);
for (const name of posts) {
  if (!links.includes(`${baseURL}/posts/${name}/`)) fail(`rss.xml: no item for ${name}`);
}
for (const link of links) {
  if (!/^https:\/\/[^/]+\/posts\/issue-\d+\/$/.test(link)) fail(`rss.xml: unexpected link ${link}`);
}
if (links.length !== posts.length) {
  fail(`rss.xml: ${links.length} items for ${posts.length} posts`);
}

// 3. Our pages, and nothing personal from upstream.
for (const path of ["/friends/", "/artifacts/"]) {
  if (!(await isFile(path))) fail(`${path}: missing`);
}
// Upstream's details would come from the site configuration: the <head>
// (description, social cards), the header menu, the footer's social links,
// the About page and the feed's channel. Posts, comments and the search index
// are the author's writing and may mention anything, so they are not checked.
const forbidden = [/issue-282/, /t\.me\//, /telegram/i, /hyi0618/, /zouzou/i, /yihong0618\.me/, /People Die, but Long Live GitHub/];
const siteParts = html =>
  [/<head\b[\s\S]*?<\/head>/, /<header\b[\s\S]*?<\/header>/, /<footer\b[\s\S]*?<\/footer>/]
    .map(pattern => html.match(pattern)?.[0] ?? "")
    .join("\n");
async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith(".html")) yield path;
  }
}
const checked = [];
for await (const path of htmlFiles(distDir)) {
  const relative = path.slice(distDir.length);
  if (relative === "/friends/index.html") continue;
  const html = await readFile(path, "utf8");
  checked.push([relative, relative === "/about/index.html" ? html : siteParts(html)]);
}
checked.push(["/rss.xml (channel)", rss.split("<item>")[0]]);
for (const [relative, text] of checked) {
  for (const pattern of forbidden) {
    if (pattern.test(text)) fail(`${relative}: contains ${pattern}`);
  }
}

console.log(report.join("\n"));
if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n${failures.join("\n")}`);
  process.exit(1);
}
console.log(
  `\nalterxyz: ${oldPaths.length} old addresses work, rss.xml has ${links.length} posts, no upstream personal links`,
);
