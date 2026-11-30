# RoboCAD Engineering Component Database

This folder is intentionally independent of the existing CAD application. It does not modify `index.html` or alter the editor's runtime behavior.

## Files

- `component-database.json` — structured snapshot of component choices and numeric values found in the RoboCAD presets/catalogs.

## Source and confidence

Values are transcribed from the existing `index.html`, `viewer_3d.html`, and `README.md` in the source commit recorded in the JSON. These are **application preset values**, not manufacturer-certified data. Displayed dimensions can differ by version or vendor; verify physical parts before using them to manufacture a chassis.

Electrical values needed for safe power and motor analysis are mostly not present in the existing options. They are intentionally `null`, rather than guessed. In particular, do not calculate a driver/battery pass from missing motor stall current, battery discharge rating, driver current capability, or regulator thermal limits.

### Known discrepancies and limitations

- The Line Follower foam tire is listed as 34 × 22 mm in the current UI preset, while the README says 34 × 14 mm. The catalog records the UI value and flags the discrepancy.
- The current app has general motor RPM and rated-voltage controls, but those are user inputs/default UI values, not verified per-model specifications. They are not copied as motor datasheet ratings.
- The tire database exposes friction/density-like preset values for silicone and foam. The density unit is not explicit, so the raw values are retained with a null unit and must not be used for mass calculations yet.
- Battery pack capacities are included only when present in the preset name (LiPo 500/1000/850 mAh). They still require verification against the actual pack label/datasheet.

## Suggested next data-collection pass

Add verified references and one record per exact part/variant. For motors capture rated voltage, gearbox ratio, output no-load speed, no-load current, stall current and stall torque. For batteries capture chemistry, series/parallel configuration, capacity, continuous discharge rating and internal resistance. For drivers and regulators capture tested thermal/current limits, operating voltage range and efficiency. Record source URL, date checked, exact vendor/model and confidence for each value.

When the database is wired into the standalone analysis page, unknown values should produce **insufficient data** messages, not optimistic results. Treat the first version as an engineering estimate and validate it against measurements on the physical robot.
