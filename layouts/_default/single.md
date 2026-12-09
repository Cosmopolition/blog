{{- /* Markdown 副本：与 HTML 版同源同内容，供 AI 代理按 Accept: text/markdown 取用 */ -}}
{{- /* 1) 正文开头若重复写了标题（Markdown 的 # 标题），去掉 */ -}}
{{- $raw := replaceRE `(?s)^\s*#\s+[^\n]*\n` "" .RawContent 1 -}}
{{- /* 2) .RawContent 不会展开 shortcode，这里把 cdnimage 换成 Markdown 图片，
          CDN 地址取自 data/cdn/images.yaml（与 layouts/shortcodes/cdnimage.html 同一份映射） */ -}}
{{- range $local, $cdn := site.Data.cdn.images.images -}}
  {{- $pat := printf `\{\{< cdnimage src="/images/posts/%s" alt="([^"]*)"[^>]*>\}\}` $local -}}
  {{- $raw = replaceRE $pat (printf `![${1}](%s)` $cdn) $raw -}}
{{- end -}}
# {{ .Title }}

{{- with .Description }}

{{ . }}
{{- end }}

> {{ .Date.Format "2006-01-02" }} · {{ .Permalink }}

{{ $raw }}
