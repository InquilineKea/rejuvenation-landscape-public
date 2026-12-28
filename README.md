# Rejuvenation Landscape — recovered-runtime audit edition
This is a revision of the public, AI-made app at https://rejuvenation-landscape.cloud.run/, recovered on Dec 28, 2026. The original TypeScript project and Cloud Run deployment credentials were not located. The public runtime asset bytes and an audited HTML entry are retained in dist; source-manifest.json records SHA256 of the original retrieved deployment. The public edition does not include the original unreviewed HTML entry. The workbench is buildless, with the exact recovered simulation core and a separately instrumented duplicate of the lifecycle solver. This is not a clinical or validated biological model.

## Run
python3 -m http.server 8769 --directory dist
Open http://127.0.0.1:8769. The default is an accessible deterministic 2D explorer. The old 3D presentation with corrected labels is at classic.html. It requires WebGL. The original distribution is archived for comparison, not the recommended primary view.

## Changes
- Match endpoint definitions: the archived benchmark used final youthful fraction (99.71296%) on architectural and final adaptive fraction (10.14755%) on biomarker. Matched adaptive fraction is 98.86699% vs 10.14755% for the fixed benchmark recipe; the default live recipe is different.
- Named clock anchors are fixed table lookups, not experimental validation; e.g. the same value for opposite states. Distinguish year-labeled archive constants from dimensionless model indices.
- Full deterministic drift roots with finite-difference Jacobian local stability, separately from true potential stationary points. Nonconservative circulation means they need not coincide. Default potential-root residuals 0.032–0.169.
- Native recovered finite-volume behavior is unchanged; instrumentation reports negative mass, mass drift, substeps, and hidden effective 0.28 flux factor. Numerical grid sensitivity is exposed.
- Pressure scan and nearest detected stable root continuation, explicitly not a physical hysteresis experiment. These are heuristic multi-start roots, not exhaustive or validated.
- Worker-driven model; run manifest includes exact asset hashes, model/version, settings, full time series, numerical diagnostics, and checks.
- Initial small analytic self-checks remain available, but no "5/5 means validated" assertion; Kramers is formula agreement, not actual first passage. Original references remain unverified until linked to actual evidence.

## Tests
node tests/audit-test.mjs
Tests verify exact series equality between original and instrumented solver across four modes, mass drift, independent central derivative checks, full drift roots, lookup invariance, corrected benchmark, pressure scan, two identical reruns, and resolution comparison. tests/verified-results.json records the numerical output of the test run. No new paid calculations or personal data were used.

## Finite-horizon first-passage resilience lab (v1)

Open `dist/fate.html` via the same local HTTP server, or follow the evidence workbench link. This is a new numerical experiment on the recovered full drift, with two frozen memory settings and active intervention off. Each heat map evaluates first entry into disjoint coordinate targets A (adaptive: x<−0.3, y>0.3) or B (senescent-coordinate: x>0.72) before the other and by a specified horizon. Probability not yet absorbed remains a third outcome. A fixed memory value is an explicit conditional model, not a clinical or measured persistent intervention.

The continuous-time jump generator uses positive upwind drift rates plus D/h² diffusion, reflecting outer boundaries by omitting outward rates and absorbing target nodes. A stable explicit stochastic matrix P=I+ΔtL is applied backwards to target indicators and independently forward to selected initial mass. The restricted mean waiting time integrates survival up to T, not an infinite expected escape time. Time here is the effective model drift/diffusion time, not the original macro time with its embedded .28 factor. Three-grid refinement reports changes at snapped starting nodes. Results are exact for this finite discretization, not exact for the continuum and not biological validation.

`node tests/fate-test.mjs` verifies probability bounds, conservation, absorption, forward/backward duality, symmetric zero-drift diffusion, monotone cumulative incidence, zero-memory identity and refinement. The default 35×35 illustrative model predicts 47.83% versus 99.33% adaptive first entry by effective T=8 from the same snapped near-origin node; the coarse-grid estimate varies substantially, as reported in the downloadable manifest and tests/fate-verified-results.json.

Browser automation: serve dist on port 19002 and start Chrome with remote debugging port 19001 (or set WEB_PORT/CDP_PORT), then `node tests/fate-browser-test.mjs`. Verified interactive map switching, grid comparison, memory zero, click-to-seed, reset, 390px layout and workbench link. No external calls, private data, paid simulation or new empirical claims.

## Public edition

This repository is a clean, independently initialized public distribution, containing only the previously publicly served client runtime, model code, synthetic numerical examples, documentation and public test artifacts. It is not a copy of private project history or any personal health data. GitHub Actions validates numerical checks and publishes the `dist` folder.
