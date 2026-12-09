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
