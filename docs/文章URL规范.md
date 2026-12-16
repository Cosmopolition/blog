# 文章 URL 规范（slug）

## 为什么要写 slug

Hugo 默认把文章文件名当作 URL 路径。文件名是中文时，分享出去的链接会被百分号编码：

```
https://mingxinwang.com/posts/%E4%BB%8A%E5%B9%B4%E7%9A%84%E5%B0%8F%E6%80%BB%E7%BB%93-2026.12.15/
```

链接能访问，但既长又不好看、不好念。在 front matter 里指定英文 `slug` 后，路径就变干净：

```
https://mingxinwang.com/posts/2026-summary/
```

## 规则

每篇新文章在 front matter 里加一行：

```yaml
slug: "2026-summary"
```

- 只能用小写英文字母、数字、连字符（`a-z0-9-`），例如 `ai-ring-2026`、`independent-app-dev-2026-01-06`
- 文件名可以继续用中文（方便在编辑器里认），URL 只看 `slug`
- ASCII 文件名（如 `AI-SOP-2026.05.10.md`、`wuzhen-2026.10.17/`）本身已经是干净 URL，可以不加
- 全站 slug 不能重复；系列文章建议在末尾带日期区分

## 已发布文章改了 URL

老链接可能已经被分享或收录，改 URL 时必须把旧路径写进 `aliases`，Hugo 会在旧地址生成跳转页：

```yaml
slug: "2026-summary"
aliases: ["/posts/今年的小总结-2026.12.15/"]
```

旧地址会自动跳到新地址，canonical 也指向新地址。

## 提交前检查

```bash
node scripts/check-post-slugs.js
```

脚本会扫描 `content/posts/` 下所有文章，发现中文 URL 片段、不合规 slug 或重复 slug 时报错（退出码 1）。

## 模板

`archetypes/default.md` 里已经预留了 `slug: ""` 字段；`hugo new posts/...` 生成新文章后填上即可。
