# frontend/site-apps

站群前端根目录。按 **工具类型 / 站点应用包** 分子文件夹，不按域名一站一目录。

```text
frontend/site-apps/
  example/       # 示范工具站（Astro web + Next app）
  # xxx/         # 以后新类型在此新增子目录
```

同类多域名共用同一子目录代码，靠 Host → `site_id` 区分。
