# Script Index

This index describes the files currently present in the repository and whether they are referenced by the current `Y2.conf`.

- **Enabled** means the file is referenced by at least one rule in the current Y2 configuration.
- **Standby** means the file exists in the repository but is not currently referenced by Y2.
- Rule counts are references in Y2, not a measure of filtering strength or runtime executions.

## Main configuration

| File | Purpose | Status |
|---|---|---|
| [`README.md`](README.md) | Repository usage, compatibility and privacy notes | Documentation |
| [`Y2.conf`](Y2.conf) | Quantumult X MITM and rewrite rules | Main config |
| [`Y2-pre-native-deps.conf`](Y2-pre-native-deps.conf) | Snapshot kept before the native-script dependency cleanup | Backup |
| [`dongqiudi-empty.json`](dongqiudi-empty.json) | Static response used by the Dongqiudi rewrite | Enabled |

## App scripts

| App / service | File | Y2 references | Scope |
|---|---|---:|---|
| 12306 | [`12306-clean.js`](12306-clean.js) | 1 | Ad response cleanup |
| 123 Cloud Drive | [`123pan-clean.js`](123pan-clean.js) | 1 | Share-page HTML ad cleanup |
| Agricultural Bank of China | [`abchina-clean.js`](abchina-clean.js) | 1 | Response-header handling |
| Ahhhhfs / XBWPYS | [`ahfs-clean.js`](ahfs-clean.js) | 1 | Page response cleanup |
| Aliyun Drive | [`alipan-clean.js`](alipan-clean.js) | 2 | Home and onboarding response cleanup |
| Amap | [`amap-clean.js`](amap-clean.js) | 7 | Home, splash, search and recommendation response cleanup |
| Shared app endpoints | [`app-clean.js`](app-clean.js) | 15 | Shared response cleanup for several app/service endpoints |
| Baidu Maps | [`baidumap-clean.js`](baidumap-clean.js) | 1 | Binary response processing |
| Bilibili | [`bilibili-json.js`](bilibili-json.js) | 2 | Splash, feed and search response cleanup |
| Bilibili | [`bilibili-mine.js`](bilibili-mine.js) | 1 | My-page response cleanup |
| Coolapk | [`coolapk-clean.js`](coolapk-clean.js) | 2 | Feed and initialization response cleanup |
| Shared empty response | [`empty-json.js`](empty-json.js) | 2 | Static empty JSON response |
| Umetrip / Hanglv Zongheng | [`hanglvzongheng-clean.js`](hanglvzongheng-clean.js) | 1 | Response-header handling |
| Instagram | [`instagram-clean.js`](instagram-clean.js) | 1 | Timeline response cleanup |
| Ping An Health | [`pingan-clean.js`](pingan-clean.js) | 1 | Response-header handling |
| Quark | [`quark-clean.js`](quark-clean.js) | 1 | Open-CMS response cleanup |
| SMZDM | [`smzdm-clean.js`](smzdm-clean.js) | 10 | Splash, home, search and content response cleanup |
| Taobao | [`taobao-pop-clean.js`](taobao-pop-clean.js) | 1 | Pop-up response cleanup |
| Weibo | [`weibo-main-clean.js`](weibo-main-clean.js) | 1 | Main page and related response cleanup |
| Weibo | [`weibo-search-clean.js`](weibo-search-clean.js) | 1 | Search response cleanup |
| WeChat link confirmation | [`weixin110-clean.js`](weixin110-clean.js) | 1 | Link-confirmation response handling |
| X | [`x-clean.js`](x-clean.js) | 1 | Home timeline response cleanup |
| Xiaohongshu | [`xiaohongshu-ad.js`](xiaohongshu-ad.js) | 1 | Home-feed ad cleanup |
| Xiaohongshu | [`xiaohongshu-watermark.js`](xiaohongshu-watermark.js) | 0 (disabled) | Retained for review; disabled because the watermark flag has not been verified in a current response |
| Ximalaya | [`ximalaya-clean.js`](ximalaya-clean.js) | 5 | Discovery and home response cleanup |
| YouTube | [`youtube-enhance.js`](youtube-enhance.js) | 1 | Player response processing |
| YouTube | [`youtube-feed-clean.js`](youtube-feed-clean.js) | 1 | Browse, search, next and Shorts response processing |
| YouTube captions | [`youtube-caption-request-v2.js`](youtube-caption-request-v2.js) | 1 | Timed-text request handling and English auto-caption session detection |
| YouTube captions | [`youtube-caption-response-v2.js`](youtube-caption-response-v2.js) | 1 | English caption translation to Simplified Chinese via Google Translate |
| Zhihu | [`zhihu-clean.js`](zhihu-clean.js) | 16 | Feed, answer, comments, search and notification response cleanup |
| Zhangshang Gongjiao | [`zhangshanggongjiao-clean.js`](zhangshanggongjiao-clean.js) | 1 | API response cleanup |

## Standby / helper files

| File | Status | Notes |
|---|---|---|
| [`server_location_v4.js`](server_location_v4.js) | External QX helper | Geo-location helper configured separately in `geo_location_checker`; not referenced by Y2 |

## Maintenance notes

- Y2 is the source of truth for what is active. A script in the repository is not automatically enabled.
- Do not delete a file solely because it has no Y2 reference; helper and experimental files may be intentionally retained.
- Before changing a script, inspect every Y2 rule that references it.
- For API response scripts, preserve unknown fields and fail open where practical.
- For binary formats such as Protobuf, only modify data when the expected structure is recognized.
- Never include access tokens, cookies, account identifiers or other secrets in issue reports or sample responses.
