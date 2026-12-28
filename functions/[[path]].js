// Cloudflare Pages Function：Markdown 内容协商
//
// 站点是静态的（免费版没有 Cloudflare 的 Markdown for Agents 边缘转换），
// 所以 Hugo 为每篇文章额外产出一份同源的 .md 副本（见 config.yaml 的 outputFormats.MARKDOWN），
// 这里按请求的 Accept 头决定给 HTML 还是 Markdown：
//
//   Accept: text/html              → HTML（浏览器、Googlebot、Bingbot）
//   Accept: text/markdown, ...     → Markdown 副本（Claude Code、各类 AI 代理）
//   Accept: */*                    → HTML（不点名 text/markdown 就不切换，避免缓存串版本）
//
// 两个版本都带 Vary: Accept，Markdown 副本带 X-Robots-Tag: noindex（避免与 HTML 版重复收录）。

const MARKDOWN_ACCEPT = /text\/(x-)?markdown/i;

function wantsMarkdown(accept) {
  return Boolean(accept) && MARKDOWN_ACCEPT.test(accept);
}

// 旧中文 URL → 英文 slug 的 301 永久跳转。
// Hugo 的 aliases 只会生成 200 + meta refresh 的跳转页（旧地址被访问时新旧两页各算一次
// pageview，且不跟随 meta refresh 的爬虫会停在 noindex 的旧页上）。
// 这里直接用 301，把旧链接的流量和权重合并到 canonical。
// 键统一小写比较；页面正文里的 aliases 仍保留作兜底。
const LEGACY_REDIRECTS = new Map([
  ["/posts/ai戒指为什么火-2026.10.30/", "/posts/why-ai-rings-are-hot/"], // AI戒指为什么火-2026.10.30.md
  ["/posts/ai能生成一切真的除了真诚-2026.04.23/", "/posts/everything-but-sincerity/"], // AI能生成一切真的，除了真诚-2026.04.23.md
  ["/posts/一只猫的生意-Miko-2026.12.18/", "/posts/miko-cat-business/"], // 一只猫的生意-Miko-2026.12.18.md
  ["/posts/一套模型看懂产品也看懂人-2026.01.11/", "/posts/liang-ning-product-thinking/"], // 一套模型看懂产品也看懂人-2026.01.11.md
  ["/posts/人生最优解-2026.04.13/", "/posts/optimal-life-notes/"], // 人生最优解-2026.04.13.md
  ["/posts/今年的小总结-2026.12.15/", "/posts/2026-summary/"], // 今年的小总结-2026.12.15.md
  ["/posts/关于ai的思考-2026.04.16/", "/posts/ai-companion-old-story/"], // 关于ai的思考-2026.04.16.md
  ["/posts/关于拍照的思考-2026.04.09/", "/posts/thoughts-on-photography/"], // 关于拍照的思考-2026.04.09.md
  ["/posts/小红书数字生意-2026.12.17/", "/posts/xiaohongshu-digital-products/"], // 小红书数字生意-2026.12.17.md
  ["/posts/带薪动一动-2026.12.20/", "/posts/workplace-fitness-rhythm-game/"], // 带薪动一动-2026.12.20.md
  ["/posts/时间游戏-2026.03.29/", "/posts/time-game-notes/"], // 时间游戏-2026.03.29.md
  ["/posts/杭州-杭钢公园-2025.12.28/", "/posts/hangzhou-hanggang-park/"], // 杭州-杭钢公园-2025.12.28.md
  ["/posts/杭州-梦马集露营地-2025.12.31/", "/posts/hangzhou-mengmaji-campsite/"], // 杭州-梦马集露营地-2025.12.31.md
  ["/posts/杭州-笕桥老街-2026.01.03/", "/posts/hangzhou-jianqiao-old-street/"], // 杭州-笕桥老街-2026.01.03.md
  ["/posts/每天2000万条笔记能被看见的不足千分之三-2026.04.12/", "/posts/20-million-notes-algorithm/"], // 每天2000万条笔记，能被看见的不足千分之三-2026.04.12.md
  ["/posts/独立小众应用-2026.04.21/", "/posts/indie-app-version-2/"], // 独立小众应用-2026.04.21.md
  ["/posts/独立应用-auday-2026.10.15/", "/posts/why-auday-is-hot/"], // 独立应用-Auday-2026.10.15.md
  ["/posts/独立应用开发-2026.01.06/", "/posts/why-i-built-aivo-awaken/"], // 独立应用开发-2026.01.06.md
  ["/posts/独立应用开发-2026.07.15/", "/posts/dreamur-dream-journal-app/"], // 独立应用开发-2026.07.15.md
  ["/posts/独立应用开发-2026.4.04/", "/posts/why-we-record-yusheng/"], // 独立应用开发-2026.4.04.md
  ["/posts/装的是焦虑还是ai-2026.03.10/", "/posts/tencent-ai-or-anxiety/"], // 装的是焦虑还是AI-2026.03.10.md
  ["/posts/锁屏待办这门生意-2026.12.22/", "/posts/ios-lockscreen-todo-business/"], // 锁屏待办这门生意-2026.12.22.md
].map(([from, to]) => [from.toLowerCase(), to]));

function legacyRedirect(url) {
  let decoded;
  try {
    decoded = decodeURIComponent(url.pathname).toLowerCase();
  } catch (e) {
    return null;
  }
  const target = LEGACY_REDIRECTS.get(decoded) || (!decoded.endsWith('/') ? LEGACY_REDIRECTS.get(decoded + '/') : null);
  if (!target) return null;
  return new Response(null, {
    status: 301,
    headers: { location: url.origin + target + (url.search || '') },
  });
}

function withHeaders(res, extra, isHead) {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(extra)) {
    if (k === 'vary') {
      const existing = headers.get('vary');
      headers.set('vary', existing && existing !== '*' ? `${existing}, ${v}` : v);
    } else {
      headers.set(k, v);
    }
  }
  return new Response(isHead ? null : res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const isHead = request.method === 'HEAD';
  if (request.method !== 'GET' && !isHead) return next();

  const url = new URL(request.url);
  const path = url.pathname;

  // 0) 旧中文 URL → 新 slug：先于静态资源直接 301（Pages Functions 接管的请求不走 _redirects）
  const redirect = legacyRedirect(url);
  if (redirect) return redirect;

  const assets = env && env.ASSETS;

  // 没有静态资源绑定时不做任何事，绝不能因此让站点挂掉
  if (!assets) return next();

  // 1) 直接访问 .md 副本：统一 content-type，并声明不索引
  if (/\.md$/i.test(path)) {
    const res = await assets.fetch(request);
    return withHeaders(res, {
      'content-type': 'text/markdown; charset=utf-8',
      'x-robots-tag': 'noindex',
      vary: 'Accept',
    }, isHead);
  }

  // 2) 普通请求：只有显式点名 text/markdown 才切到副本
  if (!wantsMarkdown(request.headers.get('accept') || '')) {
    return withHeaders(await next(), { vary: 'Accept' }, isHead);
  }

  const target = new URL(path.endsWith('/') ? `${path}index.md` : `${path}.md`, request.url);
  const mdRes = await assets.fetch(new Request(target.toString(), { method: 'GET' }));
  if (mdRes.status === 200) {
    return withHeaders(mdRes, {
      'content-type': 'text/markdown; charset=utf-8',
      'x-robots-tag': 'noindex',
      vary: 'Accept',
    }, isHead);
  }

  // 没有对应副本（首页、列表页、静态资源）就照常给 HTML
  return withHeaders(await next(), { vary: 'Accept' }, isHead);
}
