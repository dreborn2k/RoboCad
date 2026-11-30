# Datasheet verification — electrical components

This companion file is deliberately conservative. It contains datasheet-backed **IC** ratings where the part identity is unambiguous and leaves generic breakout-board ratings and motor-family data unknown when the RoboCAD option does not identify the exact manufacturer/SKU.

## What the entries mean

- `engineering/verified-electrical-specs.json` is the electrical supplement; the existing preset catalog remains a record of what the UI offers.
- Datasheet maximum, peak, current-limit and continuous values are different concepts. Never substitute one for another.
- An IC datasheet does not certify a third-party module. Module current depends on the exact PCB, copper, thermal layout, cooling, connectors and operating conditions.
- A family label such as N20, JGA25-370, JGB37-520 or TT yellow does not specify winding voltage, gearbox ratio or output-speed variant. The motor electrical fields remain `null` until a full SKU and its datasheet are provided.
- `torqueBase_kgf_cm` in the original app is an application preset, not a sourced datasheet specification. Do not present it as verified motor stall torque.

## Datasheet sources

- TI DRV8833: https://www.ti.com/lit/ds/symlink/drv8833.pdf
- Toshiba TB6612FNG: https://toshiba.semicon-storage.com/info/TB6612FNG_datasheet_en_20141001.pdf?did=10660&prodName=TB6612FNG
- ST L298: https://www.st.com/resource/en/datasheet/l298.pdf
- Infineon BTS7960B: https://www.infineon.com/dgdl/BTS7960B_PB.pdf?fileId=db3a30433d6467c9013d6a4e78e11c44

MX1508 has no traceable manufacturer-hosted datasheet tied to the exact part/vendor in the current RoboCAD option. Third-party module pages and rehosted PDFs do not satisfy the requested datasheet-only bar, so no rating has been entered.

## To complete motor ratings

Provide a photo of each motor label/package or vendor URL/full order SKU plus the corresponding manufacturer's datasheet. For every motor record voltage, gearbox ratio, output no-load speed, no-load current, stall current, and stall torque with the datasheet test conditions. Do not infer a generic family value from a visually similar motor or from the editor RPM input.
