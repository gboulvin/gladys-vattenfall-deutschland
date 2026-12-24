# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-19

### Added

- Dynamic tariff device: gross price now and next price (EUR/kWh) from the German day-ahead spot market (aWATTar), with configurable surcharges and VAT.
- Energy contract template "Vattenfall dynamic tariff" (delegated pricing: half-hourly cost and current price) and the `spot-de` tariff calendar.
- Scene triggers `cheap_price_started` and `prices_updated`, scene actions `refresh_prices` and `find_cheapest_window`, dashboard widget `tariff_status`.
- Manifest texts and documentation in English, French, German and Spanish; the integration is cloud-only and limited to Germany.
- Cover image drawn for the integration.

### Changed

- Removed the template demo code (weather station, plug, light, camera, motion sensor).
- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-vattenfall-deutschland/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-vattenfall-deutschland/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-vattenfall-deutschland/releases/tag/v1.1.0
