// alterxyz: the few changes this blog needs on top of upstream, run after
// customize_astro.mjs and before the Astro build. Everything else follows
// upstream as it is. Usage: node .github/scripts/alterxyz_site.mjs [output]
//
// - isite copies the GitHub repository description into the site
//   description and the About page. This fork inherited upstream's
//   description (his tagline), so replace it with the blog's own line. If
//   the repository description changes, this does nothing.
// - The /friends/ page (site/friends.astro) and the files in static/,
//   copied to the site root as they are.
import { cp, copyFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const rootDir = process.argv[2] ?? "output";
const repoDir = new URL("../../", import.meta.url);
const UPSTREAM_TAGLINE = "People Die, but Long Live GitHub";
const DESCRIPTION = "Hello! Let's walk with worlds!";

for (const path of [
  join(rootDir, "astro-paper.config.ts"),
  join(rootDir, "src/content/pages/about.md"),
]) {
  const source = await readFile(path, "utf8");
  await writeFile(path, source.replaceAll(UPSTREAM_TAGLINE, DESCRIPTION));
}

await copyFile(
  new URL("site/friends.astro", repoDir),
  join(rootDir, "src/pages/friends.astro"),
);
await cp(new URL("static/", repoDir), join(rootDir, "public"), {
  recursive: true,
});

console.log("alterxyz: description, friends page and static files set");
