# 箫浦

[在线阅读](https://nimbuser.github.io/poetry-site/)

箫浦的个人诗词网站，收录《梦静·梦镜·梦境》（66 首）和《海王星》（167 首），共 233 首作品，按原稿顺序编排。作品用 Markdown 保存，诗集和站点信息用 JSON 管理，构建后生成静态网站。

从首页选择诗集，进入可旋转、可缩放的 3D 星空。每首诗对应一颗星，点开可看摘句或导读，再进入独立诗页阅读全诗。全文页同样使用星空背景，返回诗集时恢复原来的视角和选中星。《海王星》的统领诗位于正中心，《梦静·梦镜·梦境》没有统领诗。

## 本地运行

需要 Node.js 18 或以上。项目没有第三方依赖，可以直接启动。

```sh
git clone https://github.com/Nimbuser/poetry-site.git
cd poetry-site
npm run dev
```

打开 [本地预览](http://localhost:4321/)。`npm run dev` 会先构建，再启动预览服务。

## 目录结构

```text
poetry-site/
├── content/
│   ├── site.json              # 站点名称、作者、简介
│   ├── collections/           # 诗集（一本诗集一个 JSON）
│   │   ├── hai-wang-xing.json
│   │   └── meng-jing.json
│   ├── poems/                 # 作品（一首诗一个 Markdown，共 233 首）
│   │   └── hai-wang-xing.md
│   ├── templates/             # 新建内容时复制这里的模板
│   └── _examples-backup/      # 原来的示例诗集和作品（已移出，未删除）
├── src/                       # 生成器代码
│   ├── content.mjs            # 读取和校验内容
│   ├── html.mjs               # 页面骨架和公共组件
│   ├── pages.mjs              # 各个页面的模板
│   └── build.mjs              # 构建流程
├── public/                    # 原样复制到 dist 的静态资源
│   └── assets/
│       ├── base.css
│       ├── pages.css
│       ├── main.js
│       ├── sky.css
│       └── sky.js
├── build.mjs                  # 构建入口
├── serve.mjs                  # 本地预览服务
└── dist/                      # 构建产物（自动生成）
```

## 新增一首诗

1. 在 `content/poems/` 里新建一个 `.md` 文件，文件名就是网址里的作品标识，建议用拼音或英文，例如 `qiu-ye.md`。
2. 复制 `content/templates/poem.md` 的内容，改成你的作品。
3. 重新运行 `npm run dev` 或 `npm run build`。

一个完整的作品文件长这样：

```md
---
title: 山居
collection: hai-wang-xing
date: 2026-03-18
order: 168
tags: [山水, 五言, 春]
location: 杭州
---

雨后山初静，
松间月自明。
一溪清响处，
不是世间声。

## 注

这里可以写异文、注音或创作背景。

## 随笔

这里可以写写作时留下的旁白。
```

`date` 可以留空（写成 `date:`），页面会显示“未系年”，作品也不会进入 RSS。

### 字段说明

| 字段 | 是否必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 作品标题 |
| `collection` | 是 | 所属诗集的 `slug`，要和 `content/collections/` 里的对应 |
| `date` | 否 | 写作日期，格式 `YYYY-MM-DD`；留空则显示“未系年” |
| `order` | 否 | 在诗集里的排序，数字越小越靠前 |
| `tags` | 否 | 标签，可以写成 `[山水, 春]` 或 `山水, 春` |
| `location` | 否 | 写作地点 |
| `dedication` | 否 | 题赠文字，例如“赠某某” |
| `excerpt` | 否 | 星空预览和作品索引使用的摘句。不填时自动取第一节 |
| `summary` | 否 | 可选的星空导读。有内容时优先于摘句显示 |
| `align` | 否 | 默认居中；新诗可以写 `left` 左对齐 |
| `draft` | 否 | 设为 `true` 时不会构建到站点里 |

正文用空行分段。`## 注` 和 `## 随笔` 这样的二级标题会单独显示为注释区，可以写多个。原稿里的红字随笔已经整理到 `## 随笔`，异文和注音整理到 `## 注`，不会混进诗的正文。

## 当前内容的整理规则

《海王星Neptune.docx》《梦静·梦镜·梦境.docx》导入时按下面的方式处理：

- 每一首作品一个 Markdown 文件，`order` 保留原稿顺序。
- Word 里整段红字是随笔，放入 `## 随笔`。
- 行内红字如果是诗句用字，并回正文；异文、注音放入 `## 注`。
- 同一行没有标点却有两句话时，视为同一句的两种写法，一般取前一句，后一句记入 `## 注`。
- 原稿末尾单独成段的日期（如“2018.9.21”）转为作品日期；只有年月的（如“2018.10”）保留在正文里，页面显示“未系年”。
- 原稿里没有套标题样式的标题（如“庄周梦蝶”“无题（二）”）已补识别。
- 作者自作的译文放入 `## 译文` 区。
- 原稿没有标点的古体作品补了标点：一句一行时逗号、句号交替；两句并成一行的，行末用句号；问句用问号。现代自由诗不加标点。
- 原稿中的“盖风”按作者要求统一写作“盖凡”，《盖凡（佳人行）》左对齐排版。
- 没有写日期的作品不补日期，统一显示“未系年”。
- 两本诗集之间重名的作品，网址会加后缀区分，如《如梦令》是 `ru-meng-ling-2`。
- 原来的 3 本示例诗集和 6 首示例作品在 `content/_examples-backup/`，没有删除。

## 新增一本诗集

在 `content/collections/` 里新建 JSON 文件，例如 `cheng-shi.json`：

```json
{
  "slug": "cheng-shi",
  "title": "城市集",
  "subtitle": "霓虹与人群之间",
  "description": "写城市生活与夜晚的短章。",
  "emblem": "城",
  "accent": "#6b6a8a",
  "order": 3
}
```

- `slug` 会出现在网址里，只能用**小写字母、数字和连字符**。
- `emblem` 用于标识诗集，不填会自动取标题第一个字。
- `accent` 是这本诗集的强调色。

- 默认把诗集的第一首放在星空中心。将 `hasLeadPoem` 设为 `false`，所有作品均作为普通星显示。

## 修改站点信息

编辑 `content/site.json`：

- `title`：站点名
- `author`：作者名
- `tagline`：首页副标题
- `description`：站点简介，也会用于搜索引擎描述
- `bio`：关于页的自我介绍，可以写多段
- `email`：联系邮箱，留空则不显示
- `links`：外部链接，例如 `[{ "label": "豆瓣", "url": "https://..." }]`
- `baseUrl`：部署后的完整域名，例如 `https://poetry.example.com`
- `basePath`：部署在子路径时使用；部署在域名根目录就留空
- `startYear`：页脚版权起始年份

## 构建与部署

```sh
npm run build
```

生成的静态文件位于 `dist/`。本仓库向 `main` 推送后，GitHub Actions 会构建并发布到 [GitHub Pages](https://nimbuser.github.io/poetry-site/)。工作流会在构建时自动设置正式域名和 `/poetry-site` 子路径。

部署到其他静态托管服务时，在 `content/site.json` 设置对应的 `baseUrl` 和 `basePath`，重新构建后发布 `dist/`。

## 自定义外观

大部分颜色、字体和间距都在 `public/assets/base.css` 顶部的 `:root` 变量里：

```css
:root {
  --paper: #f7f2e8;    /* 纸张底色 */
  --ink: #211e1a;      /* 正文颜色 */
  --cinnabar: #9d2f2a; /* 朱砂红 */
  --serif: "Songti SC", ...;
  --sans: "PingFang SC", ...;
}
```

页面使用系统自带的中文字体，不依赖外部字体服务，打开速度快，也不需要联网加载字体。

## 说明

`content/poems/` 里现在是两部诗集共 233 首作品：《海王星》167 首，《梦静·梦镜·梦境》66 首。想增删作品，直接操作这些 Markdown 文件即可，页面代码不需要改。旧示例已备份在 `content/_examples-backup/`，确认不需要后可以自行删除。
