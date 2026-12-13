# Quantumult X Rewrite Scripts

This repository contains the active rewrite configuration and the response-processing scripts used by it.

## Active configuration

- [Y2.conf](https://raw.githubusercontent.com/Cioein/K/main/Y2.conf) — active Quantumult X rewrite and MITM configuration.
- [Script index](SCRIPT-INDEX.md) — files referenced by Y2 and their intended scope.
- [Changelog](CHANGELOG.md) — notable maintenance changes.
- [Version notes](VERSION.md) — development-channel compatibility notes.

## Backup

- [Y2-pre-native-deps.conf](Y2-pre-native-deps.conf) is a historical configuration snapshot. It is not the active remote configuration.

## Usage notes

- Import the Y2 raw URL above as the remote rewrite configuration in Quantumult X.
- Y2 is the source of truth for active script references. A JavaScript file in the repository is not automatically enabled.
- Do not import individual scripts as rewrite rules; Y2 calls them when their matching request is seen.
- `server_location_v4.js` is a separate geo-location helper and is not called by Y2.
- Scripts should preserve unknown response fields and pass the original response through when the expected format is not recognized.
- Protobuf handlers are format-sensitive. A successful local or synthetic test does not prove compatibility with the current app response or a physical device.

## Compatibility and privacy

App APIs and response formats change. Ad filtering is best-effort and cannot guarantee removal of every server-side or encrypted ad. The YouTube caption v2 scripts send caption text to Google's translation endpoint when translation is requested. No third-party Worker is required by Y2.

Never publish request samples containing access tokens, cookies, account identifiers, or other private values.
