# [1.5.0](https://github.com/noumenallabs/BharatKshetra/compare/v1.4.0...v1.5.0) (2026-12-20)


### Features

* **data:** gate evidence relevance, shrine scope, India bounds and cross-district duplicates ([#120](https://github.com/noumenallabs/BharatKshetra/issues/120)) ([afc50a2](https://github.com/noumenallabs/BharatKshetra/commit/afc50a24223304db3cf7130acd3a66ee482af810)), closes [#119](https://github.com/noumenallabs/BharatKshetra/issues/119)

# [1.4.0](https://github.com/noumenallabs/BharatKshetra/compare/v1.3.0...v1.4.0) (2026-12-20)


### Features

* **data:** check sampled evidence quotes against live pages in CI; add Gemini worker brief ([#103](https://github.com/noumenallabs/BharatKshetra/issues/103)) ([f96ec0c](https://github.com/noumenallabs/BharatKshetra/commit/f96ec0cb7bb7e242ad1a6b2c70570e56fbb0fe51))

# [1.3.0](https://github.com/noumenallabs/BharatKshetra/compare/v1.2.1...v1.3.0) (2026-12-20)


### Features

* **data:** add a data gate that requires sourced, grounded seed data ([#102](https://github.com/noumenallabs/BharatKshetra/issues/102)) ([e37cef1](https://github.com/noumenallabs/BharatKshetra/commit/e37cef16b2a059443a2d2324f1404c71d881252f))

## [1.2.1](https://github.com/noumenallabs/BharatKshetra/compare/v1.2.0...v1.2.1) (2026-12-19)


### Bug Fixes

* **atlas:** drop the state scope from the explore list once the user is located ([#68](https://github.com/noumenallabs/BharatKshetra/issues/68)) ([de24e75](https://github.com/noumenallabs/BharatKshetra/commit/de24e75783ddb8e3595efa3d70ba78a149bd7aa0))

# [1.2.0](https://github.com/noumenallabs/BharatKshetra/compare/v1.1.0...v1.2.0) (2026-12-19)


### Features

* **atlas,search:** consolidate Atlas, Map, MVT filter parity, and Search PRs ([#64](https://github.com/noumenallabs/BharatKshetra/issues/64)) ([70390d4](https://github.com/noumenallabs/BharatKshetra/commit/70390d4941a55d2acbcbe812b501aa3fcf6adb2f))

# [1.1.0](https://github.com/noumenallabs/BharatKshetra/compare/v1.0.0...v1.1.0) (2026-12-19)


### Features

* **public:** consolidate temple detail, circuits, saved itinerary, and corrections features ([#65](https://github.com/noumenallabs/BharatKshetra/issues/65)) ([d6fe9e7](https://github.com/noumenallabs/BharatKshetra/commit/d6fe9e7263aa4a95b4f2562858b059149f08c4d1))

# 1.0.0 (2026-12-19)


### Bug Fixes

* **admin:** stabilize mutations, unify temple editor, and hide ephemeral CRUD ([#59](https://github.com/noumenallabs/BharatKshetra/issues/59)) ([41e764a](https://github.com/noumenallabs/BharatKshetra/commit/41e764ad39c78819abf8ae686a15d7e1c9df7468))
* **deps:** pin semver to patched releases for GHSA-rfgr-cjwv-66j6 ([#11](https://github.com/noumenallabs/BharatKshetra/issues/11)) ([3e63fe2](https://github.com/noumenallabs/BharatKshetra/commit/3e63fe24aded12bd5045650e2cf611b035fabaf5))
* **map, admin:** keep the map clear of panels and stop admin pretending to save ([#2](https://github.com/noumenallabs/BharatKshetra/issues/2)) ([c49f1d9](https://github.com/noumenallabs/BharatKshetra/commit/c49f1d98566c7de363bccfd427e0d419b5d43f39))
* stop temple detail leaking drafts, fix state links, and take the standalone parts of [#5](https://github.com/noumenallabs/BharatKshetra/issues/5) ([#4](https://github.com/noumenallabs/BharatKshetra/issues/4)) ([2c19325](https://github.com/noumenallabs/BharatKshetra/commit/2c193250fa9542ce96c03528ab7de1dec3682492))


### Features

* **atlas:** add dynamic state routes, pass1-urban seeds, security headers, and UI refinements ([49e309d](https://github.com/noumenallabs/BharatKshetra/commit/49e309d77909b3923c34062a4c1e5ec42ede3cde))
* **atlas:** expand pan-India coverage, ingestion pipeline, verification, and fix admin hydration ([0c095ed](https://github.com/noumenallabs/BharatKshetra/commit/0c095ed82fe8616cd82f2934ba4de7a76d98f159))
* **atlas:** explore sheet, locate-me, regression suite and Hindu-shrine scope ([#3](https://github.com/noumenallabs/BharatKshetra/issues/3)) ([0668de6](https://github.com/noumenallabs/BharatKshetra/commit/0668de6a650d42a82a4cbabf6592edf20e1be40b))
* **db:** carry legacy temples into places and keep them in sync, step 2 ([#7](https://github.com/noumenallabs/BharatKshetra/issues/7)) ([e7fc607](https://github.com/noumenallabs/BharatKshetra/commit/e7fc607a5564aa81c6af5ee16d0fadbe3d3337b6))
* **db:** place/dossier schema and roles, step 1 (additive) ([#6](https://github.com/noumenallabs/BharatKshetra/issues/6)) ([b129336](https://github.com/noumenallabs/BharatKshetra/commit/b1293367e80723be4877d610fb81b21a9d029b6a)), closes [#5](https://github.com/noumenallabs/BharatKshetra/issues/5)
* **design:** Gazetteer for pilgrims tokens and spec (phase 1) ([#1](https://github.com/noumenallabs/BharatKshetra/issues/1)) ([e8dc948](https://github.com/noumenallabs/BharatKshetra/commit/e8dc9489569293d42abcca60df9fb2d496fd50da))
* **public:** gate public temple reads on the public projection, step 3 ([#8](https://github.com/noumenallabs/BharatKshetra/issues/8)) ([e391183](https://github.com/noumenallabs/BharatKshetra/commit/e39118328b865fe9272325ada9aa76339952e816))
* **seeds:** consolidate All-India temple seed data (Waves 1–9 + National Flagships: 9,422 enrichments, 2,780 additions) ([#63](https://github.com/noumenallabs/BharatKshetra/issues/63)) ([7359ac5](https://github.com/noumenallabs/BharatKshetra/commit/7359ac51b900a97c5319e2f2619b7ee0e4e235c7))
