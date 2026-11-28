# Abiegale Lai · 个人网站

## 本地审阅

开发分支为 `portfolio-redesign`。改版前的公开站点保存在 Git 提交 `59a777a`，可从该提交恢复旧版。

在新版目录运行以下命令，然后打开 [本地预览](http://127.0.0.1:4174/)。

```powershell
python -m http.server 4174 --bind 127.0.0.1
```

HTML 文件已生成。修改内容后，使用 Python 3.10 或更新版本运行 `python scripts/build.py`，然后刷新浏览器。生成脚本只用 Python 标准库。

## 结构

| 文件 | 用途 |
| --- | --- |
| `content/site.json` | 首页介绍、MFA 信息、About 正文、联系方式和研究问题 |
| `content/projects.json` | 项目简介、媒介、作品封面、原始文档、视频链接与精选顺序 |
| `scripts/build.py` | 共享导航、首页、研究页、档案和项目模板 |
| `assets/site.css`、`assets/filmstrip.js` | 排版和胶片带交互 |
| `assets/media/`、`images/` | 优化后的 WebP 和原始媒体 |
| `edgerunner/` | 可独立访问的展览网站及其反馈配置 |

旧站已经使用静态 HTML，因此新版继续生成可直接打开的 HTML。模板把重复的导航和项目框架集中起来。访客无需 JavaScript 即可阅读页面和打开项目。轻量 JavaScript 为首页胶片带提供连续循环、暂停、鼠标拖动和方向键操作。触屏使用浏览器原生横向滑动，手指纵向滑动仍可滚动页面。播放在鼠标悬停、键盘聚焦、离开视区和后台标签页时暂停。系统开启减少动态效果时只保留手动操作。

## 从旧站迁入的内容

- 旧首页使用 `images/web_1.jpg` 作为整屏背景。原始文件继续保留在素材目录。旧轮播使用 CSS 把重复的 `rolling1.png` 至 `rolling5.png` 垂直向上滚动，静置时加绿色滤镜，悬停时暂停并恢复颜色。
- 旧仓库有五个独立项目页、作品索引、About 页面、GitHub Pages 仓库配置、45 张图片和 10 个字体文件，以及项目的外链视频。旧项目仍使用 `p1_watched.html` 到 `p5_hero.html` 的原路径。Contact 仍可通过旧锚点 `index.html#contact-area` 到达。
- 五个项目的简介和视频链接来自旧 HTML。现有的 28 张项目文档图都保留原图，并另存浏览用 WebP。在项目页点击「Full-size image」可打开原图。
- 新首页在原始 3D 渲染上叠放标题和介绍。原始 JPEG 存在 `images/homepage-render.jpg`，网页使用响应式 WebP，按视口取景。精选作品采用艺术家提供的封面，包含 UNDERCLASS_HERO、Lexibloom 和 Lingnan Reflected in Blooms。原件保存在 `images/projects_thumbnails/`。
- 提交 `59a777a` 保留旧布局、原始页面措辞和动画。原始媒体路径仍可以直接访问。

## 添加项目

1. 把原图放入 `images/`，把适合网页的 WebP 放入 `assets/media/`。封面建议约 960 px 宽。文档图保留原有比例，另存较清晰的浏览图并核对原图可打开。
2. 在 `content/projects.json` 添加项目。使用唯一的根目录文件名，例如 `my-work.html`。填写 `title`、`description`、`medium`、`cover` 和 `alt`。确认年份后填写 `year`，暂缺可用 `null`。把 `featured` 设为 `true` 可加入首页胶片带，顺序与清单一致。卡片将缩略图铺满 16∶10 画框，可用可选的 `coverPosition` 来调整焦点，例如 `50% 40%`。
3. `boards` 可包含多张文档图。每项填写 `image`、`original`、`caption`、`width` 和 `height`。可选 `related` 指向清单中其他项目的 URL。
4. 可用 `sections` 添加概念、过程、研究问题或参考资料。各项接受 `title` 和可选的 `paragraphs`、`figures`（`image`、`alt`、`caption`）以及 `links`（`label`、`url`）。图解可使用 SVG 或普通图片。单个外链视频可用 `video`，多个可用 `videos`，每项填 `title` 和 `url`，或使用本地 `file` 及可选 `poster`、`captions`。
5. 运行 `python scripts/build.py`，检查首页卡片、直接访问新 URL，以及桌面和移动端布局。修改 `site.json` 后也使用同一命令重新生成。

## EDGERUNNER 与发布

- 展览页使用个人网站下的独立路径 `edgerunner/`。首图使用现有 v08 装置图纸。它保留折叠内容、图解、「Skip to feedback」、展开的反馈区和原有独立 JavaScript 配置。底部有返回艺术家网站的链接。
- `edgerunner/config.js` 已配置 EDGERUNNER 的公开 Formspree 端点。登录表单所有者账号后，可通过 **Submissions → Inbox** 查看留言，并在 **Workflow → Email** 管理通知收件人。个人网站的 Contact 区使用邮件链接。参阅 [Formspree 收件设置](https://help.formspree.io/articles/form-and-project-settings/changing-a-form-email-address/)。
- 两份网站共用 `ABIEEE-OG12/Portfolio` 的 GitHub Pages 站点。发布源为 `main` 分支根目录，提交已生成的 HTML 和 `.nojekyll` 即可发布。站点使用相对路径，展览页可直接通过 `https://abieee-og12.github.io/Portfolio/edgerunner/` 访问。印刷二维码使用该永久地址。参阅 [GitHub Pages 发布设置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 待核对

- 五个旧项目的创作年份在源码中未标明，等待确认后通过清单补齐。
- UNDERCLASS_HERO 的旧页面引用了 `images/projects_details/project5/5.4.jpg`，旧仓库里缺少这个文件。引用记录保存在 `missingSourceFiles`，页面展示其余可用图。
- 个人网站邮箱沿用旧站的联系图。旧项目视频沿用原链接，外部视频播放权限有待确认。
- 研究页是可继续编辑的课题入口。实际研究档案可以在提供进一步材料后补入。
