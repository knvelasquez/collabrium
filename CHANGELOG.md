# Changelog

All notable changes to the frontend are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and releases use [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Production builds and deployments are triggered only by `prod-*` tags.
- Docker images are published with the exact tag version and `latest`.
- Frontend releases deploy directly to the VPS without depending on `collabrium-infra`.
- `DEPLOY_PATH` remains static and does not include the release version.

## [0.1.0] - 2026-12-30

### Added

- Initial frontend version.
