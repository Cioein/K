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
- Removed the obsolete legacy YouTube caption experiment scripts. The newer caption experiment files remain in standby and are not enabled by Y2.

### Compatibility and verification
- Hardened YouTube Protobuf varint parsing.
- Ran JavaScript syntax checks and selected synthetic response tests.
- These checks do not replace testing with the live apps and current server responses.

## Earlier history

Earlier changes are preserved in the Git commit history. This file will record future user-visible changes as they are made.
