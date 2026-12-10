# My Blog

Live site: <https://blog.alterxyz.com/>  
Source repository: <https://github.com/alterxyz/gitblog>

Articles remain in the repository's GitHub Issues. The existing GitHub Actions workflow generates the site with isite and Zola, then publishes it to GitHub Pages. The README and `BACKUP/` files are generated separately; avoid editing those files as the source of an article.

The navigation menu lives in `config.toml`. Its Artifacts entry points to <https://artifact.alterxyz.com/>. The stable shortcut <https://blog.alterxyz.com/artifacts/> is a static HTML redirect to the same site, with a clickable fallback link.

The menu entry Friends points to <https://blog.alterxyz.com/friends/>, the
friend links page `static/friends/index.html`. It is a static page, so its menu
is a hand-made copy of the one in `config.toml`: when you change that menu,
change the copy too. To add a friend, add one `<li>` to its list.

Extra static pages live in `static/`; the Pages workflow copies them into the generated site's static directory before building. Pushes to `master` that change `config.toml`, `static/`, or the Pages workflow automatically deploy. Issue edits keep using the existing publishing flow. A manual run of **Deploy static content to Pages** is available for other rebuilds.

The blog and My Artifact are independent projects. Adding an artifact does not require rebuilding or changing the blog.

Local folder-management data stays out of the repository: `.local/` is in
`.gitignore`, and the other names are ignored per clone in `.git/info/exclude`.
Install the local
pre-push guard once per clone with `git config core.hooksPath .githooks`.
It checks Git path metadata in every unpublished commit, including paths added
and then removed before a push, and rejects local-only history branches.
The **Check private paths** workflow also checks each pushed or proposed tree.
Neither check opens private records or key files.
For a new branch or tag, CI checks the commits that the default branch does
not contain yet. After changing the check, run
`node --test scripts/check-public-files.test.mjs`; CI runs the same tests.

## Upstream

This repository is a GitHub fork of <https://github.com/yihong0618/gitblog>.
Upstream `master` mixes the template code with another author's posts
(`BACKUP/`, `README.md`, `feed.xml`). Do not merge it, rebase onto it, or use
**Sync fork** on GitHub. Port useful code changes by hand.

To see upstream code changes since the last review:

```sh
git remote add upstream https://github.com/yihong0618/gitblog.git  # once per clone
git fetch upstream
git diff 0ff2f9b..upstream/master -- . ':!BACKUP' ':!README.md' ':!feed.xml'
```

Last review: upstream `0ff2f9b` (2026-12-10). After a review, replace that
commit in the command above. Open follow-up work is in `TODO.md`.

- Ported: isite v0.2.4 (renamed release files), code highlighting and emoji
  shortcodes in `config.toml`, and explicit read permissions for the Pages job.
  From the 2026-12 review: a Pages artifact named per run attempt, a wait for
  that artifact before deploying, and the `actions: read` permission it needs.
  The wait checks the REST artifact list, but `deploy-pages` lists artifacts
  through another service, so it can still fail with `No artifacts named
  "pages-artifact-1"`. That happened once on 2026-12-10; re-running the run
  deployed it. If it happens again, re-run the failed run.
- Not ported: the July 2026 move from Zola to Astro (AstroPaper theme, a fork
  of isite, CJK preview images, an RSS check). It changes the site design and
  moves posts from `/issue-N/` to `/posts/issue-N/`, so old links would break.
  On 2026-11-16 the owner decided to stay on Zola for now. If a new design is
  wanted later, migrate with redirects from every old `/issue-N/` address.
  Later Astro-only work (search index, page scripts, `verify_site.mjs`) and
  the `tui/` reader are not ported either.

## Versions

The Pages workflow pins three things; upgrade them together and compare the
built pages with the live site before pushing.

- isite v0.3.2 (`ISITE_VERSION`). isite v0.4 renders each post to HTML
  itself, so Zola no longer sees the headings: the table of contents
  disappears, heading anchors such as `/issue-7/#xi-shi` change, and code
  blocks lose their colours in the even theme. Stay on v0.3.x unless the
  site moves to another engine. isite v0.4 also defaults to Hugo, so a newer
  isite needs `--engine zola`, which the workflow already passes.
- Zola v0.23.6 (`ZOLA_VERSION`). Zola 0.22 moved highlighting to
  `[markdown.highlighting]` with new theme names; `one-dark-pro` is the
  closest to the old default. Zola 0.23 runs Tera on post content, so
  `skip_content_templating` keeps text such as `{{ name }}` or `{% if %}` in
  a post as it is; without it one such post fails the whole build.
- The even theme at a fixed commit (`EVEN_REVISION`) of branch `terav2` in
  `kemingy/even`, the port of the theme to Zola 0.23. The default branch
  `main` still targets older Zola. If that commit ever becomes unreachable,
  the build fails at the theme step; pick the new head of the Zola 0.23 port.
