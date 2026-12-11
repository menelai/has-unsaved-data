# Changelog

## 6.0.0 (2026-12-11)

### Features

- standalone, signal-friendly rewrite of the library
- `provideHasUnsavedData()` provider and the functional `hasUnsavedDataGuard`
- pluggable `HasUnsavedDataConfirmService` with a native `window.confirm` fallback
- per-component confirmation texts, lazy i18n resolvers and SSR-safe `beforeunload` handling
- demo application built with standalone components and signal forms

### BREAKING CHANGES

- `HasUnsavedDataModule` was removed in favour of `provideHasUnsavedData()`
- `HasUnsavedDataConfirmService.confirm()` now accepts a single readonly options object
- the peer dependency requires Angular 22
