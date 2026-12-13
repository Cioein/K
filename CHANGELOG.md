# Changelog

Notable repository changes are recorded here. This is a maintenance log, not a guarantee that every app endpoint has been verified on a physical device.

## 2026-12-14

### Documentation and repository structure
- Added a project README with setup guidance, safety notes and direct Y2 links.
- Added a categorized script index with current Y2 reference counts.
- Added this changelog and a development-version note.

### Script maintenance
- Replaced several third-party rewrite references with scripts hosted in this repository.
- Added a local static JSON response for the Dongqiudi rewrite.
- Improved Zhihu endpoint-specific filtering and retained the existing tab configuration.
- Improved 123 Cloud Drive share-page HTML ad cleanup without intentionally changing download controls.
- Tightened empty-metadata handling in Coolapk and Quark filters.
- Simplified unused helper code in the Weibo main-page script.
- Removed the obsolete legacy YouTube caption experiment scripts.
- Re-enabled the newer YouTube caption v2 request/response scripts in Y2 for English auto-captions translated into Simplified Chinese. Caption text is sent to Google Translate; live app behavior still requires device testing.

### Compatibility and verification
- Hardened YouTube Protobuf varint parsing.
- Ran JavaScript syntax checks and selected synthetic response tests.
- These checks do not replace testing with the live apps and current server responses.

### Reliability audit
- Fixed missing Weibo main-page dispatch entries for card-list and timeline handlers.
- Made the 123 Cloud Drive HTML cleanup pass through unchanged when an ad container cannot be balanced safely.
- Narrowed Zhihu's generic `ad` marker check so false and empty values do not classify ordinary items as ads.
- Added response-size and traversal-work bounds to the heavier response cleaners to avoid unbounded processing on unexpectedly large payloads.
- Disabled the unverified Xiaohongshu watermark rewrite while retaining its script for future review; it no longer intercepts note-feed responses.
- Replaced the bus API ad-flag text substitution with bounded JSON-aware updates to avoid altering matching text inside string values.
- These changes were reviewed against the current Y2 references; they have not been verified against every live app response or on a physical device.
- Fixed the YouTube player JSON branch to return a Quantumult X response object instead of a bare string.
- Hardened YouTube player/feed ad-key checks against inherited object-property names and added a 50,000-node JSON traversal ceiling; oversized or pathological responses pass through unchanged.
- Added an 8 MiB response-size guard to the Taobao pop-up cleaner.

## Earlier history

Earlier changes are preserved in the Git commit history. This file will record future user-visible changes as they are made.
