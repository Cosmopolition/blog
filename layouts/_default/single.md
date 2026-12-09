{{- /* Markdown 副本：与 HTML 版同源同内容，供 AI 代理按 Accept: text/markdown 取用 */ -}}
# {{ .Title }}

{{- with .Description }}

{{ . }}
{{- end }}

> {{ .Date.Format "2006-01-02" }} · {{ .Permalink }}

{{ .RawContent }}
