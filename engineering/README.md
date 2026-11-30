function openEngineeringAnalysis() {
  const payload = {
    motorPreset: $("motorPreset")?.value || null,
    motorProfileId: null,
    motorRpm: $("motorRpm")?.value ? Number($("motorRpm").value) : null,
    motorRatedV: $("motorRatedV")?.value ? Number($("motorRatedV").value) : null,
    extGearRatio: $("extGearRatio")?.value ? Number($("extGearRatio").value) : null,
    driveType: $("driveType")?.value || null,
    wheelDia: $("wheelDia")?.value ? Number($("wheelDia").value) : null,
    wheelWidth: $("wheelWidth")?.value ? Number($("wheelWidth").value) : null,
    tireType: $("tireType")?.value || null,
    batteryType: $("batteryType")?.value || null,
    batteryCount: $("batteryCount")?.value ? Number($("batteryCount").value) : null,
    batteryLayout: $("batteryLayout")?.value || null,
    driverPreset: $("driverPreset")?.value || null,
    robotWeight_g: Number($("teleWeight")?.textContent?.replace(/[^0-9.]/g, "")) || null
  };
  try {
    localStorage.setItem("robocad_engineering_handoff_v1", JSON.stringify(payload));
  } catch (e) {}
  window.open("./engineering/analysis.html", "_blank", "noopener,noreferrer");
}

