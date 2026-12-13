<div align="center">

# Quantumult X · K

**轻量 · 模块化 · 稳定优先的 Quantumult X 重写集合**

![GitHub last commit](https://img.shields.io/github/last-commit/Cioein/K?style=flat-square&label=updated) ![GitHub repo size](https://img.shields.io/github/repo-size/Cioein/K?style=flat-square&label=repo%20size) ![GitHub language](https://img.shields.io/github/languages/top/Cioein/K?style=flat-square)

围绕常用 iOS 应用整理的 MITM 重写与辅助脚本。  
尽量减少不必要的外部脚本依赖，优先保证正常功能与网络请求稳定。

[直接获取 Y2.conf](https://raw.githubusercontent.com/Cioein/K/main/Y2.conf) · [脚本索引](SCRIPT-INDEX.md) · [更新日志](CHANGELOG.md) · [版本说明](VERSION.md)

</div>

---

## 项目导航

| 文档 | 内容 |
|---|---|
| [脚本索引](SCRIPT-INDEX.md) | 按应用查看脚本、用途和当前 Y2 引用状态 |
| [更新日志](CHANGELOG.md) | 记录重要脚本与配置变更 |
| [版本说明](VERSION.md) | 当前开发状态与兼容性约定 |
| [提交历史](https://github.com/Cioein/K/commits/main) | 查看每次代码变更 |

## 快速使用

| 项目 | 地址 |
|---|---|
| Y2 主配置（Raw） | [Y2.conf](https://raw.githubusercontent.com/Cioein/K/main/Y2.conf) |
| Y2 主配置（GitHub） | [查看文件](https://github.com/Cioein/K/blob/main/Y2.conf) |
| 修改前备份 | [Y2-pre-native-deps.conf](https://github.com/Cioein/K/blob/main/Y2-pre-native-deps.conf) |

### 使用前准备

1. 确认已安装并正常使用 Quantumult X。
2. 按 Quantumult X 的说明配置并信任 MITM 证书。
3. 在 Quantumult X 中导入或更新上方的 Y2 配置。
4. 仅启用自己实际使用的重写项目；遇到异常时，先停用对应项目并回退到备份。

> MITM 会让指定 HTTPS 请求经过本地解密处理。请只使用自己信任的配置，并了解证书带来的隐私与安全影响。

## 功能范围

| 应用 / 服务 | 主要脚本 | 用途 |
|---|---|---|
| Bilibili | `bilibili-json.js`、`bilibili-mine.js` | 响应内容清理、页面精简 |
| YouTube | `youtube-enhance.js`、`youtube-feed-clean.js` | 播放器与信息流响应处理 |
| X | `x-clean.js` | 响应内容清理 |
| 知乎 | `zhihu-clean.js` | 推荐流、搜索、通知等内容清理 |
| 微博 | `weibo-main-clean.js`、`weibo-search-clean.js` | 首页及搜索页面精简 |
| 高德地图 | `amap-clean.js` | 页面内容清理 |
| 小红书 | `xiaohongshu-ad.js`、`xiaohongshu-watermark.js` | 广告与图片处理 |
| 酷安 / 夸克 / 123 云盘 | 对应 `*-clean.js` | 页面或接口内容清理 |
| 百度地图 | `baidumap-clean.js` | 二进制响应处理 |
| 微信链接 | `weixin110-clean.js` | 链接确认相关处理 |
| 其他应用 | 对应 `*-clean.js` | 以 Y2.conf 中实际启用的规则为准 |

脚本文件名用于标识用途，具体匹配范围以 Y2.conf 中的规则为准。

## 目录结构

```text
K/
├── Y2.conf                    # 当前 Quantumult X 重写配置
├── Y2-pre-native-deps.conf    # 配置回滚快照
├── *-clean.js                 # 按应用拆分的处理脚本
├── SCRIPT-INDEX.md            # 脚本索引
├── CHANGELOG.md               # 更新日志
├── VERSION.md                 # 版本与兼容性说明
└── README.md                  # 项目入口
```

## 设计原则

- **稳定优先**：尽量只处理明确的广告或推广字段，不随意改动正常内容。
- **失败放行**：解析失败或遇到未知数据结构时，尽可能保留原始响应。
- **减少外部依赖**：优先使用仓库内维护的脚本，降低第三方脚本地址失效的影响。
- **按应用维护**：脚本按应用命名，便于定位、测试和单独回退。
- **谨慎处理二进制数据**：Protobuf 等响应只在结构可识别时修改。

## 文件说明

- `Y2.conf`：当前使用的 Quantumult X MITM / rewrite 配置。
- `Y2-pre-native-deps.conf`：本轮减少第三方脚本依赖前的配置备份。
- `*-clean.js`：各应用的响应处理脚本。
- `server_location_v4.js`：IP 地理位置辅助脚本。
- `youtube-caption-*-v2.js`：暂存的字幕实验脚本，当前未由 Y2.conf 启用。

## 维护状态

本仓库目前采用持续更新的开发分支，尚未发布正式语义化版本。脚本是否启用以当前 `Y2.conf` 为准；仓库中存在但未被引用的文件不代表已经启用。语法检查和模拟数据测试不能替代真实设备与实际接口验证。

## 更新与反馈

配置和脚本会根据实际接口变化逐步维护。应用版本、服务端接口或响应结构变化，都可能影响重写效果。

如果遇到广告残留、页面空白、登录异常、视频或评论加载问题，请提供：
- 出问题的应用和页面；
- 发生问题的大致时间；
- 对应请求的 URL（请先删除 access_key、token、cookie 等个人凭证）；
- 必要时提供脱敏后的响应样本。

请勿公开提交账号密码、Cookie、Access Token、个人身份信息或完整抓包文件。

---

<div align="center">

**Keep it clean. Keep it stable.**

</div>
