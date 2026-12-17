# Contributing

Thanks for helping improve the diamond battery lab. This is a research simulation, so the bar for changes is **physics you can cite**, not just code that runs.

## Ground rules

1. **Every number needs a source.** New material constants, benchmarks or instrument specs go in `data/*.json` with a URL and a confidence label (`sourced`, `derived` or `uncertain`).
2. **Say what kind of check it is.** A new validation row must be labelled *fitted*, *consistency check* or *independent prediction*. Only untuned predictions count in the headline.
3. **No fudge factors.** If a parameter has to be tuned, explain the physics behind it and record it in `docs/SIMULATION_VS_PHYSICAL.md`.
4. **Keep the tests green.** Run `npm test` before opening a pull request. If you change a validated result on purpose, update the test's expected range and explain why.
5. **No hazardous detail.** Keep contributions to device physics, transport and measurement. Do not add isotope production, enrichment or handling procedures.

## Getting started

```bash
git clone https://github.com/k-devvv/NDB--Nanon-Diamond-Battery-
cd NDB--Nanon-Diamond-Battery-
npm test              # physics smoke tests, ~2 s, no dependencies
npm run serve         # then open /web/ in a browser
```

## Where things live

| Change | Files |
|---|---|
| Electron scattering and stopping power | `src/transport.js`, `validation/validate_transport.js` |
| Diode physics (collection, voltage, temperature) | `src/device.js` |
| Source and stack geometry | `src/sim.js` |
| Real-world loads and parts | `src/scenario.js`, `docs/REAL_WORLD_SCENARIOS.md` |
| Instruments, UI, 3D lab | `web/app.js`, `web/index.html` |
| Reference data | `data/benchmarks.json`, `data/materials.json`, `data/lab.json` |

## Good first contributions

- Add hopping conduction in heavily doped layers, to fix the low-temperature collapse (predicted ~125 K, measured below 100 K).
- Add energy-loss straggling to `src/transport.js`.
- Add a tritium source and a published tritium betavoltaic benchmark.
- Find measured Ni-63 emitted power vs. source thickness (the only current reference is a simulation).
- Find a published dark I-V curve for a diamond p-n diode.

## Pull requests

Keep them focused: one physics change or one feature per pull request. Describe what changed, which validation rows moved, and by how much.
