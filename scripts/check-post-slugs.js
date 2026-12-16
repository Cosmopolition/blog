#!/usr/bin/env node
// 检查 content/posts 下每篇文章的 URL 片段是否为纯 ASCII
// 背景：Hugo 默认用文件名当 URL 路径；中文文件名会让分享链接变成一长串 %E4%BB%8A...
// 规则：
//   1. front matter 写 slug: "英文小写-数字-连字符"；文件名本身是纯 ASCII 的可以省略
//   2. slug 不能重复
//   3. 已发布文章改了 URL 时，把旧路径写进 aliases（本脚本只做提醒）
// 用法：node scripts/check-post-slugs.js
// 退出码：0 = 全部合规，1 = 有问题

const fs = require('fs');
const path = require('path');

const POSTS_DIR = path.join(__dirname, '..', 'content', 'posts');
const SAFE_URL = /^[A-Za-z0-9._-]+$/;
const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function frontMatter(text) {
  const m = text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\s*(?:\r?\n|$)/);
  return m ? m[1] : '';
}

function scalar(fm, key) {
  const line = fm.split(/\r?\n/).find((l) => l.trim().startsWith(`${key}:`));
  if (!line) return null;
  let v = line.slice(line.indexOf(':') + 1).trim();
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  return v;
}

function hasAliases(fm) {
  return /^aliases:/m.test(fm);
}

function collectPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const posts = [];
  for (const name of fs.readdirSync(POSTS_DIR).sort()) {
    const full = path.join(POSTS_DIR, name);
    const stat = fs.statSync(full);
    if (stat.isFile() && /\.(md|html)$/i.test(name) && !/^_?index\./i.test(name)) {
      posts.push({
        file: full,
        rel: path.relative(path.join(__dirname, '..'), full),
        name: name.replace(/\.(md|html)$/i, ''),
        text: fs.readFileSync(full, 'utf8'),
      });
    } else if (stat.isDirectory()) {
      for (const idx of ['index.md', 'index.html']) {
        const bundleFile = path.join(full, idx);
        if (fs.existsSync(bundleFile)) {
          posts.push({
            file: bundleFile,
            rel: path.relative(path.join(__dirname, '..'), bundleFile),
            name,
            text: fs.readFileSync(bundleFile, 'utf8'),
          });
          break;
        }
      }
    }
  }
  return posts;
}

const errors = [];
const warnings = [];
const seen = new Map();
const posts = collectPosts();

for (const post of posts) {
  const fm = frontMatter(post.text);
  const slug = scalar(fm, 'slug');
  const effective = slug || post.name;

  if (slug !== null && slug !== '' && !SAFE_SLUG.test(slug)) {
    errors.push(
      `${post.rel}: slug "${slug}" 不合规（只能用小写字母、数字、连字符，例如 2026-summary）`
    );
  }
  if (!SAFE_URL.test(effective)) {
    const hint = slug
      ? 'slug 里不能有中文或空格'
      : `文件名含非 ASCII 字符，请在 front matter 加 slug: "英文短链"` +
        (hasAliases(fm) ? '' : '，并把旧路径加进 aliases 保留旧链接');
    errors.push(`${post.rel}: URL 片段 "${effective}" 会被百分号编码 — ${hint}`);
  }

  const key = effective.toLowerCase();
  if (seen.has(key)) {
    errors.push(`${post.rel}: URL 片段 "${effective}" 与 ${seen.get(key)} 重复`);
  } else {
    seen.set(key, post.rel);
  }

  if (slug && !SAFE_URL.test(post.name) && !hasAliases(fm)) {
    warnings.push(
      `${post.rel}: 已有 slug，但没写 aliases；如果这篇文章之前发布过，请加 aliases 保留旧链接`
    );
  }
}

for (const w of warnings) console.log(`WARN  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);

if (errors.length) {
  console.log(`\n✗ ${errors.length} 个问题（共扫描 ${posts.length} 篇文章）`);
  console.log('规则见 docs/文章URL规范.md；可用 node scripts/check-post-slugs.js 复检');
  process.exit(1);
}

console.log(`✓ ${posts.length} 篇文章的 URL 片段均为纯 ASCII`);
