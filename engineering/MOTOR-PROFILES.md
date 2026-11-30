# Motor profile guide

The motor profile database is a separate reference for the future standalone engineering analysis page. It does not modify or import values into `index.html`.

## Sources and confidence

- `datasheet_reference`: based on a datasheet or public manufacturer/vendor technical table. It is still labelled reference unless its exact SKU and test conditions match the user's motor.
- `marketplace_reference`: based on a common Shopee marketplace/retailer listing. Useful as a default, never described as exact by default.
- `user_input`: values entered or measured by the user.
- `user_measurement`: highest practical confidence for testing on an actual unit.
- `confidence: unknown`: calculation is incomplete.

Unknown values are `null`. They must never be converted to zero or guessed by the UI.

## UI behavior

For a standalone analysis page:

1. Select a motor category.
2. Select a preset profile.
3. Show profile source and confidence.
4. Allow editing every value.
5. Automatically label edited values as `user_input`.
6. Offer save, reset, import JSON, and export JSON.
7. Store active overrides in `localStorage` under a RoboCAD-specific key.
8. Show missing-data warnings before driver/battery calculations.

## Default and override order

`user override → exact user profile → datasheet reference → marketplace reference → app preset`

Use of a marketplace default should display:

> “Nilai referensi marketplace — belum tervalidasi dengan datasheet/SKU motor Anda.”

Use of an exact datasheet row should display:

> “Referensi datasheet — cocokkan nomor SKU, tegangan dan rasio gearbox.”

## Profiles already included

- N20 marketplace 6V/200 RPM
- GA12-N20 datasheet reference 6V/100 RPM
- GA12-N20 encoder marketplace reference 6V/150 RPM
- JGA25-370 marketplace 12V/130 RPM
- JGA25-370 no-gearbox datasheet baseline 12V
- JGB37-520 12V/270:1/22 RPM datasheet reference
- JGB37-520 12V/200 RPM marketplace reference
- TT plastic 1:48/6V reference
- TT metal 1:90/6V reference
- Custom motor blank

## Example of profile edit

A user can change voltage, gear ratio, no-load RPM, no-load current, stall current, rated torque, stall torque and mass. Each changed field should be tagged with `sourceType: user_input` and a warning should remain visible until the user has supplied a datasheet or test result.

## Important limitation

Marketplace and generic family labels do not prove that a specific physical unit matches the profile. This database makes common variants easier to select, while retaining explicit uncertainty instead of presenting them as exact universal motor values.
