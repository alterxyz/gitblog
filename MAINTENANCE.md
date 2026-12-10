# My Blog

Live site: <https://blog.alterxyz.com/>  
Source repository: <https://github.com/alterxyz/gitblog>

Articles remain in the repository's GitHub Issues. The GitHub Actions workflow
**Deploy static content to Pages** (`.github/workflows/generate_site.yml`)
generates the site the way upstream does, with isite and Astro (the AstroPaper
theme), then publishes it to GitHub Pages. It runs when an Issue or comment
changes, when a push to `master` changes `static/`, `site/`, `.github/astro/`,
`.github/scripts/` or the workflow, and by hand. The README and `BACKUP/` files
are generated separately by `generate_readme.yml`; avoid editing those files as
the source of an article.

Each post is at `/posts/issue-N/`, where N is its issue number. The feed stays
at `/rss.xml`; as upstream builds it, each item's date is the post's last edit.
The home page at alterxyz.com reads that feed.

The custom domain `blog.alterxyz.com` is set in the repository's Pages
settings (no `CNAME` file is needed with Actions deployments).

## Following upstream

On 2026-12-10 the owner decided that this blog follows upstream
`yihong0618/gitblog` as it is and trusts its choices (see `AGENTS.md`). We change
only what would break otherwise:

- In upstream's files, marked `alterxyz:`: the menu (Artifacts and Friends
  instead of upstream's Top tag and About post), social links (GitHub and X;
  no Telegram), the RSS check skipping its comparison once while production
  still serves the Zola feed, and loading hints for images pasted into an issue
  as raw `<img>` tags (upstream's `verify_site.mjs` stops the build without
  them, and its optimizer only handles Markdown images).
- `.github/scripts/alterxyz_site.mjs`: isite takes the site description from the
  GitHub repository description, which this fork inherited from upstream (his
  tagline); the script puts the blog's own line in its place. It also adds the
  friends page (`site/friends.astro`) and copies `static/` to the site root
  (`/artifacts/` redirects to <https://artifact.alterxyz.com/>).
- `.github/scripts/alterxyz_legacy.mjs` and `alterxyz_verify.mjs`: every address
  of the old Zola site, listed in `site/legacy.json`, keeps working through a
  redirect page (old heading anchors such as `/issue-7/#xi-shi` included, and
  the old per-tag feeds), and the build stops if any of them, a post in
  `rss.xml`, or our pages go missing, or upstream's personal links return.
- The workflow pins AstroPaper (`ASTRO_PAPER_REVISION`). Upstream follows its
  `main`, because his customization script changes with it; our copy only
  changes when we port it, so an unpinned theme could stop every deployment.

To see upstream code changes since the last review:

```sh
git remote add upstream https://github.com/yihong0618/gitblog.git  # once per clone
git fetch upstream
git diff 0ff2f9b..upstream/master -- . ':!BACKUP' ':!README.md' ':!feed.xml'
```

Last review: upstream `0ff2f9b` (2026-12-10). After a review, replace that
commit in the command above.

To take an upstream change: copy his files under `.github/astro/` and
`.github/scripts/` again (`git checkout upstream/master -- <path>`), re-apply
the `alterxyz:` changes, port changes to his workflow into ours by hand (his
carries his domain and social links), set `ISITE_REVISION` to his, and set
`ASTRO_PAPER_REVISION` to AstroPaper's `main` of that day. Then run a full
build (below) before pushing. Upstream `master` mixes the template code
with his posts (`BACKUP/`, `README.md`, `feed.xml`): do not merge it, rebase
onto it, or use **Sync fork** on GitHub. The `tui/` reader is his own app and
is not ported.

`deploy-pages` sometimes reports `No artifacts named "pages-artifact-1"` even
though the upload worked (once on 2026-12-10); re-run the failed run.

## Checking a change before pushing

Run the workflow's steps in a scratch copy of the repository (not in this
folder): build isite at `ISITE_REVISION`, copy AstroPaper at
`ASTRO_PAPER_REVISION` to `output`, run `isite generate` with a token passed
as `GH_TOKEN=$(gh auth token)`, `npm install --prefix output`, then the
scripts in the order of the workflow. `alterxyz_verify.mjs` prints every old
address with where it goes and stops on any problem.

## Rolling back to Zola

The move to Astro is one merge commit on `master` (2026-12-10). To go back to
the Zola site, revert that merge and push; the push deploys the Zola version:

```sh
git revert -m 1 <merge commit>   # git log --merges --oneline --grep "Move the blog to Astro"
git push origin master
```

The Zola site served `/issue-N/` directly; after a rollback the new
`/posts/issue-N/` addresses stop working.

## Local guards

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
