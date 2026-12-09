{{- /* Markdown 副本：与 HTML 版同源同内容，供 AI 代理按 Accept: text/markdown 取用 */ -}}
{{- /* 正文开头若重复写了标题（Markdown 的 # 标题），去掉，避免副本里出现两次标题 */ -}}
{{- $raw := replaceRE `(?s)^\s*#\s+[^\n]*\n` "" .RawContent 1 -}}
# {{ .Title }}

{{- with .Description }}

{{ . }}
{{- end }}

> {{ .Date.Format "2006-01-02" }} · {{ .Permalink }}

{{ $raw }}
