# ANTLab Portal

ANTLab 模型 API 门户静态前端，包含主页与关于页。

## 在线预览

直接点击下方链接，即可在浏览器中打开并体验完整前端界面与交互效果：

| 页面 | 在线体验地址 |
| --- | --- |
| 主页 | [打开 ANTLab 主页](https://labacr.github.io/antlab-portal/) |
| 关于页 | [打开 ANTLab 关于页](https://labacr.github.io/antlab-portal/about/) |

## 在线效果预览

### 主页

点击图片可直接跳转体验在线主页（支持深浅主题切换、代码示例切换、模型名称联动与一键复制）：

[![点击在线体验 ANTLab 主页](docs/preview-home.png)](https://labacr.github.io/antlab-portal/)

### 关于页

点击图片可直接跳转体验在线关于页（包含请求链路拓扑图、服务范围、使用与数据说明、问题反馈模板）：

[![点击在线体验 ANTLab 关于页](docs/preview-about.png)](https://labacr.github.io/antlab-portal/about/)

## 项目简介

### 基本定位

这是一个纯静态前端项目，不需要构建步骤，也不依赖任何第三方前端框架，直接通过静态托管或 GitHub Pages 即可访问。

### 后端说明

仓库中只包含前端页面和静态资源，不含后端源码。账号登录、API 密钥管理、额度和模型列表均由现站 New API 服务提供：

- 控制台：`https://api.antl.net/dashboard`
- 模型广场：`https://api.antl.net/pricing`
- OpenAI 兼容接口地址：`https://api.antl.net/v1`

## 主要特性

### 视觉与主题

- 保留 ANTLab 蚂蚁与神经网络主题元素，采用深空科幻默认配色。
- 支持深色科幻模式与浅色实验室模式无闪烁切换（浅色模式下全站按钮、终端栏、代码区与节点统一为白/浅灰配色），并自动记住主题偏好。
- 全站采用切角按钮、HUD 战术括号边框、矢量科幻箭头、菱形端口与双层切面连接线，深浅主题对比清晰。

### 交互与动效

- 内置轻量神经星图 Canvas 背景、卡片指针聚光、雷达扫描环、按钮扫光与箭头悬浮微动效。
- 顶部提供动效暂停开关，并自动跟随系统减少动效偏好，暂停或切到后台时停止动画帧。
- 主页接入工作台支持接口地址和配置文件一键复制，内置 OpenCode（`opencode.json`）、Codex（`config.toml`）、CURL、客户端四种配置切换与安全语法高亮。
- 输入 Model ID 后自动更新四种配置中的模型名称，并保留移动端菜单、6 条常见问答展开和关于页目录滚动联动。
- 新增阿里云稳定链路与旧模型下线公告，以及对齐官方原价、按人民币（CNY）计价说明与后台实时单价跳转链接（`https://api.antl.net/pricing`）。

### 嵌入兼容

- 内置 New API iframe 嵌入检测：识别到父级站点为 `https://api.antl.net` 时，会自动隐藏重复顶栏，将控制台外链改为顶层跳转，并将动效暂停按钮移至右下角悬浮显示。

## 目录结构

```text
antlab-portal/
├── index.html                  主页（接口地址、代码示例、快捷入口、三步指南、常见问题）
├── portal.css                  主样式表（当前引用版本 ?v=4.1）
├── motion.css                  动效与聚光样式（当前引用版本 ?v=4.1）
├── home.js                     主题切换、菜单、复制、代码 Tab、模型名联动、嵌入兼容
├── motion.js                   滚动入场、卡片微倾斜、聚光跟踪、神经星图背景与动效开关
├── about/
│   └── index.html              关于页（服务范围、使用与数据说明、可复制反馈模板）
├── assets/
│   ├── antlab-logo-icon.png    网页图标（favicon）
│   ├── antlab-logo-nobg.png    品牌标志（页头、徽章、路由总线、拓扑图、页脚）
│   ├── inter-regular.ttf       Inter 常规字重字体
│   ├── inter-bold.ttf          Inter 粗体字重字体
│   └── inter-LICENSE.txt       Inter 字体开源许可协议
├── docs/
│   ├── preview-home.png        主页在线效果预览图
│   └── preview-about.png       关于页在线效果预览图
└── README.md                   项目说明文档
```

## 部署与维护说明

### 静态部署

把目录中除 `README.md` 和 `docs/` 外的全部文件和子目录上传到任意静态托管服务（例如 Nginx、Cloudflare Pages 或 GitHub Pages），保持相对路径不变即可。

### 常见维护项

- 如需修改接口地址或控制台跳转链接，请同步检查 `index.html`、`about/index.html` 和 `home.js` 中的 `https://api.antl.net`。
- 更新 `portal.css`、`motion.css`、`home.js` 或 `motion.js` 后，请同步递增两处 HTML 文件中的 `?v=...` 版本号，方便浏览器刷新缓存。
- 页面示例中仅使用占位符 `YOUR_API_KEY` 与 `YOUR_MODEL_ID`，不含真实密钥或敏感配置。
