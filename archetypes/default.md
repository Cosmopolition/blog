---
title: "{{ replace .Name "-" " " | title }}"
# URL 路径（必填）：英文小写字母、数字、连字符，如 "2026-summary"
# 不写 slug 且文件名是中文时，分享链接会被百分号编码
slug: ""
date: {{ .Date }}
draft: true
tags: []
# 分类选择（详见 docs/博客分类说明.md）：
# 技术：flutter、编程语言、开发随笔/踩坑记
# 生活：旅行与体验、运动与健康
# 创作/作品：ios应用、摄影
# 学习路径：课程/书单/资源整理
# 日志：月记、年度回顾
categories: []
description: ""
cover:
  image: ""  # 封面图片路径，如 "images/cover.jpg"
  alt: ""    # 图片描述（SEO友好，用于社交分享）
  caption: ""  # 图片标题
---

