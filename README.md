# Speakwell · 开源英语表达练习室

一个**完全开源、免登录、零后端依赖**的日常英语表达练习网页应用。任何人点开公开链接即可直接练习多口音职场听力、自信开口、PREP 观点陈述、小组讨论句型与 1 分钟 Presentation 模拟。

## 核心特点

- **打开即用，人人可用**：纯静态 HTML / CSS / ES Modules，无任何登录墙、无 API Key 门槛、无第三方追踪。
- **多口音听力训练**：内置 3 组真实职场会议片段，支持印度英语（`en-IN`）、英国英语（`en-GB`）、美国英语（`en-US`）实时语音合成、`0.75× / 1× / 1.25×` 倍速、逐句高亮跳转与关键意群单独跟读。
- **全站示范读音 + 3 步练习卡片**：覆盖自信表达、清晰陈述观点（PREP）、小组讨论与 Presentation 模拟四大模块，所有示范句与 12 条高频讨论句型均可一键听读音、收藏或复制。
- **离线表达教练**：内置 30+ 条面向中文母语者的自然表达改写规则、逐词修改对比与实用句式骨架，纯浏览器本地即时运行。
- **Presentation 工作台**：支持演讲草稿自动保存、实时词数与时长估算、1/2/3 分钟倒计时、本机麦克风试录与实时音频电平表（录音仅留存在当前浏览器内存，可下载 `.webm` / `.m4a`）。
- **本地优先与 JSON 备份**：练习记录、每周节奏目标、收藏句型保存在 `localStorage`，支持随时导出/导入 JSON 备份并在多设备间无重合并。

## 本地运行

项目无需安装任何依赖或构建工具，使用任意静态服务器即可预览：

```bash
python3 -m http.server 4173
```

然后在浏览器访问 `http://127.0.0.1:4173`。

## 公开部署（让所有人点开链接即可使用）

### 方式一：GitHub Pages（推荐，完全免费）

本项目已内置 `.github/workflows/deploy.yml`：

1. 在 GitHub 新建一个公开仓库（如 `speakwell`），将本目录全部文件推送到 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "feat: initial open-source Speakwell studio"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/speakwell.git
   git push -u origin main
   ```
2. 打开仓库的 **Settings → Pages → Build and deployment**，将 **Source** 选为 **GitHub Actions**。
3. 等待约 30 秒部署完成后，即可获得人人可访问的公开链接：`https://<你的用户名>.github.io/speakwell/`。

### 方式二：Vercel / Cloudflare Pages / Netlify

直接导入仓库或拖入本文件夹即可上线，无需填写 Build Command，输出目录为 `.`（根目录）。

## 定制你的练习内容

所有听力脚本、练习卡片、常用句型与 FAQ 都集中在 [`scripts/data.js`](./scripts/data.js)，表达教练规则集中在 [`scripts/coach.js`](./scripts/coach.js)，欢迎直接修改或提 PR 扩展更多职场/校园场景。

## 开源协议

基于 [MIT License](./LICENSE) 开源。
