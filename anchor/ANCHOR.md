# Anchor System — Medical-Supply Delivery Drone Network

## Mission
Deliver time-critical medical items — blood products, lab samples, medicines, AEDs — between hospitals, labs and clinics in one region, faster and more reliably than road transport.

## Scope for this program
- **Region:** choose a real region with public hospital location data (decide in F0, wk 1). Record it here.
- **Fleet:** 10–60 drones, BVLOS operations.
- **Elements:** vehicles, payload/cold chain, hubs (launch/recovery, charging or battery swap), dispatch & fleet software, UTM / airspace integration, remote pilots & ops center, hospital interfaces, maintenance.
- **Stakeholders:** hospital lab & pharmacy staff, clinicians, patients, remote pilots, ops manager, regulator (FAA or EASA/national CAA), UTM provider, local community, insurers, health-system executives.

## Key tensions (good architecture material)
- Delivery speed vs. safety vs. noise vs. cost per delivery
- Vehicle class: multicopter vs fixed-wing vs VTOL hybrid
- Drop (parachute/tether) vs landing; hub-and-spoke vs mesh
- Autonomy level vs pilot-to-drone ratio
- Cold-chain integrity for blood products
- Regulatory path: waivers vs BVLOS rule vs specific-category authorization

## Data rule
Use only public information: operator press material, regulator documents, papers, open datasets. No employer data. Simulated data is fine — label it.

## Artifact index (filled as you go)
| Module | Artifact | Path | Status |
|---|---|---|---|
| F0 | Public repo with notebook template, retrieval assistant, first SimPy model and AI-use log. | course content: course/modules/F0-ai-native-toolkit/ · your work: drone-network/ (notebooks/, tools/regassist/, sim/, docs/) | content generated; learner work not started |
| C1 | Architecture description: 3 concepts, DSM, complexity metric, decision log. Mentor review required. | | not started |
| C2 | ConOps, requirements + trace matrix, N², V&V plan, SORA assessment. | | not started |
| C3 | Charter, rework simulation, real-options valuation. | | not started |
| C4 | Recommendation deck, review scores, facilitation reflection. | | not started |
| E1 | Version-controlled system model + generated docs. Mentor review required. | | not started |
| M1 | Technology roadmap with improvement-rate evidence. | | not started |
| E2 | Validated model, surrogate, tradespace report, flexibility valuation. | | not started |
| M2 | Unit-economics model, demand-analytics notebook, AI ROI case. | | not started |
| E3 | STPA analysis, AI component spec, assurance case. | | not started |
| M3 | Enterprise architecture + transformation proposal. | | not started |
| T1 | Paper, open-source release, portfolio page, recorded defense. | | not started |
