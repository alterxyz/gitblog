# 待办

## 跟进上游 gitblog

2026-12-09 核过上游 `yihong0618/gitblog` 到 `b87039a`。下面的计划要在一个新会话里做。先做第一步；第二步要本人先拍板。

### 现状

- 我们用的是 isite v0.2.4、Zola v0.20.0 和 even 主题。主题没有钉版本：每次构建都现拉 `kemingy/even` 的最新版。最近 11 次发布里 9 次成功，2 次因为同时有新发布而被取消，没有失败过。
- 上游从 2026-07 起改用 Astro：主题是 AstroPaper，isite 用的是他自己 fork 后从源码编译的版本。文章地址也从 `/issue-N/` 改成了 `/posts/issue-N/`。2026-11-16 本人定过：先留在 Zola（见 MAINTENANCE.md）。
- 上次核对（`cc28e4c`）之后，上游的代码改动都在 2026-12-08：
  1. Astro 站内搜索提速（预先打包搜索索引，放到 Web Worker 里查），以及 Astro 定制脚本的调整。只对 Astro 有用。
  2. `tui/`：一个在终端里读他博客的客户端，包名和数据都是他自己的。不搬。
  3. 发布流程加固：Pages 产物名带上重跑次数（`pages-artifact-${{ github.run_attempt }}`），上传后等产物出现再部署，权限加上 `actions: read`。这是通用修复，可以搬。
  4. `main.py`（生成 README）没有改动。
- 新版本：isite 已到 v0.4.1（`kemingy/isite`），Zola 已到 v0.23.6。

### 为什么现在值得做

我们不钉主题版本，主题一更新，我们的构建就可能直接失败。isite v0.3.2 的更新说明里写了：新主题配旧版 Zola（低于 0.23）可能会坏。主题最后一次更新是 2025-11-30，所以目前还没坏。

### 第一步：留在 Zola 里升级（不改文章地址，也不改外观）

- [ ] 把 isite 升到 v0.4.1。v0.4 起默认引擎改成了 Hugo，所以命令里要写明 `--engine zola`。先跑 `isite generate --help` 核对参数，再用它的「钉住主题版本」功能把 even 钉住。v0.4 还加了 HTML 净化：文章里带原始 HTML 的地方要核对显示效果。
- [ ] 把 Zola 升到能和这一版 isite、even 主题一起用的版本，目标是 0.23.x。已知的不兼容改动有两处。0.22 起，代码高亮配置从 `[markdown] highlight_code` 移到了 `[markdown.highlighting]`，配色主题也换了。0.23 起，模板引擎 Tera 升到 v2，shortcode 被去掉。如果 even 主题还不支持 0.23，就停在能用的最高版本，并在 MAINTENANCE.md 里写明原因。
- [ ] 搬上游的发布流程加固（上面第 3 条）。
- [ ] 先在本地完整构建一遍，再和线上逐项对比：首页、文章页（代码块、表情、评论和点赞）、标签页、`rss.xml`、`/artifacts/` 跳转、`/friends/` 友链页。isite 要读公开 Issue，需要 GitHub token：临时用 `GH_TOKEN=$(gh auth token)` 传进去，不写进任何文件。
- [ ] 本地对过没问题，再推到 `master`。工作流文件一改，推送就会自动发布。发布后把线上再对一遍。
- [ ] 更新 MAINTENANCE.md 里的版本说明。

### 第二步（可选，要本人先定）：跟上游迁到 Astro

- 能得到：新外观、站内搜索、自动生成的分享图，以后也能直接跟进上游的改进。
- 要付出：
  - 文章地址从 `/issue-N/` 变成 `/posts/issue-N/`。每个旧地址都要跳转到新地址，X 上和其他地方的旧链接才不会失效。
  - 主页 alterxyz.com 依赖博客。它直接链接了 `/issue-4/`、`/issue-5/`、`/issue-9/`，它的同步脚本也读 `https://blog.alterxyz.com/rss.xml`。迁移后要改这些链接，重新同步，再部署主页。主页部署要本人点头。
  - `static/` 里的两个页面要搬到新站：`/artifacts/` 跳转和 `/friends/` 友链页。导航里的 Artifacts 和 Friends 也要在新主题里重新配置。
  - 上游的 Astro 定制（`customize_astro.mjs`、`BodyEnd.astro` 等）是照他的博客写的。要挑着搬，并且去掉里面他的个人信息。
- [ ] 本人决定迁不迁。要迁的话，另开一个分支做，所有旧地址的跳转都验证过，再合进 `master`。
