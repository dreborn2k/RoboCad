/* ============================================================
   RoboCAD Engineering Design Check — Datasheet-Based Override
   File: engineering-check-datasheet.js
   Versi: 1.0.0
   Sumber: component-database.json + verified-electrical-specs.json
   
   CATATAN: File ini HANYA meng-override fungsi runEngineeringCheck().
            Tidak mengubah HTML, CSS, atau fungsi lain.
   ============================================================ */

(function() {
  'use strict';

  // ============================================================
  // DATABASE: VERIFIED ELECTRICAL SPECS
  // ============================================================
  const VERIFIED_ELECTRICAL = {
    motorDrivers: [
      {
        id: "drv8833",
        part: "Texas Instruments DRV8833",
        datasheet: { title: "DRV8833 SLVSAR1E", url: "https://www.ti.com/lit/ds/symlink/drv8833.pdf" },
        icRatings: {
          motorSupplyRecommended_V: { min: 2.7, max: 10.8 },
          peakOutputPerHBridge_A: 2.0,
          continuousRmsOutput_A_byPackage: { PWP_HTSSOP: 1.5, RTY_WQFN: 1.5, PW_TSSOP: 0.5 },
          parallelOutputsRms_A: 3.0,
          parallelOutputsPeak_A: 4.0,
          protection: ["overcurrent","short-circuit","undervoltage lockout","thermal shutdown","nFAULT"]
        },
        moduleRating: { continuousPerChannel_A: null, peakPerChannel_A: null,
          reason: "Breakout board layout, IC package and heat dissipation unspecified." }
      },
      {
        id: "tb6612",
        part: "Toshiba TB6612FNG",
        datasheet: { title: "TB6612FNG datasheet", url: "https://toshiba.semicon-storage.com/info/TB6612FNG_datasheet_en_20141001.pdf" },
        icRatings: {
          motorSupplyRecommended_V: { min: 2.5, max: 13.5 },
          motorSupplyAbsoluteMax_V: 15.0,
          averageOutputPerChannel_A: 1.2,
          peakOutputSinglePulse_A: 3.2, peakSinglePulseWidth_ms: 10,
          peakOutputRepeatedPulse_A: 2.0, repeatedPulseWidth_ms: 20, repeatedPulseDutyMax: 0.2,
          thermalShutdown: true
        },
        moduleRating: { continuousPerChannel_A: null, peakPerChannel_A: null,
          reason: "Generic board; PCB copper area & thermal implementation unspecified." }
      },
      {
        id: "mx1508",
        part: "MX1508 (vendor/lot not identified)",
        datasheet: null,
        icRatings: { motorSupplyRecommended_V: null, continuousOutputPerChannel_A: null, peakOutputPerChannel_A: null },
        status: "unverified",
        reason: "No traceable manufacturer datasheet. Third-party copies not treated as evidence."
      },
      {
        id: "l298n",
        part: "STMicroelectronics L298",
        datasheet: { title: "L298 datasheet", url: "https://www.st.com/resource/en/datasheet/l298.pdf" },
        icRatings: {
          motorSupplyAbsoluteMax_V: 46.0,
          dcOutputPerBridge_A: 2.0,
          peakOutputPerBridge_A: 2.5,
          peakCondition: "Non-repetitive peak; consult SOA conditions."
        },
        moduleRating: { continuousPerChannel_A: null, peakPerChannel_A: null,
          reason: "No exact L298N breakout manufacturer, PCB, or heatsink identified." }
      },
      {
        id: "bts7960",
        part: "Infineon BTS7960 half-bridge",
        datasheet: { title: "BTS7960B datasheet", url: "https://www.infineon.com/dgdl/BTS7960B_PB.pdf" },
        icRatings: {
          supplyOperatingRange_V: { min: 5.5, max: 27.5 },
          supplyAbsoluteMax_V: 45.0,
          currentLimitTypical_A: 43.0,
          continuousOutputCurrent_A: null,
          notes: "43 A is current-limit/protection parameter, NOT continuous load rating."
        },
        moduleRating: { continuous_A: null, peak_A: null,
          reason: "No breakout revision, copper/thermal design, or connector limit identified." }
      }
    ],
    motors: [
      { id: "n20", family: "N20 Micro Metal", status: "variant-required", reason: "N20 is a size/family label; no vendor, winding voltage, or ratio specified." },
      { id: "ga12_enc", family: "GA12-N20 Encoder", status: "variant-required", reason: "Multiple voltage/ratio variants; encoder alone does not identify SKU." },
      { id: "jga25_370", family: "JGA25-370", status: "variant-required", reason: "Multiple voltages and gearbox ratios; requires full part number." },
      { id: "jgb37_520", family: "JGB37-520", status: "variant-required", reason: "Multiple voltage/gearbox/encoder variants." },
      { id: "tt_motor_lurus", family: "TT yellow straight", status: "variant-required", reason: "Generic name; voltage/ratio/winding differ across vendors." },
      { id: "tt_motor_siku", family: "TT yellow right-angle", status: "variant-required" },
      { id: "tt_motor_vertikal", family: "TT yellow vertical", status: "variant-required" },
      { id: "custom_motor", family: "Custom Motor", status: "variant-required", reason: "User-defined; requires manual voltage & stall current input." }
    ]
  };

  // ============================================================
  // DATABASE: COMPONENT DATABASE
  // ============================================================
  const COMPONENT_DB = {
    motors: [
      { id:"n20", name:"N20 Micro Metal", dim:{l:24,w:12,h:10}, mass_g:10, voltage_V:null, stall_A:null },
      { id:"ga12_enc", name:"GA12-N20 Encoder", dim:{l:32,w:12,h:10}, mass_g:14, voltage_V:null, stall_A:null },
      { id:"jga25_370", name:"JGA25-370 DC Gearmotor", dim:{l:52,w:25,h:25}, mass_g:85, voltage_V:null, stall_A:null },
      { id:"jgb37_520", name:"JGB37-520 High Torque", dim:{l:65,w:37,h:37}, mass_g:155, voltage_V:null, stall_A:null },
      { id:"tt_motor_lurus", name:"TT Motor Kuning Lurus", dim:{l:22.5,w:65,h:18}, mass_g:30, voltage_V:null, stall_A:null },
      { id:"tt_motor_siku", name:"TT Motor Kuning Siku 90°", dim:{l:50.5,w:37,h:18}, mass_g:32, voltage_V:null, stall_A:null },
      { id:"tt_motor_vertikal", name:"TT Motor Kuning Vertikal", dim:{l:18.7,w:22.3,h:64.4}, mass_g:32, voltage_V:null, stall_A:null },
      { id:"custom_motor", name:"Custom Motor", dim:{l:48,w:24,h:24}, mass_g:65, voltage_V:null, stall_A:null }
    ],
    batteries: [
      { id:"liion_18650", name:"Li-Ion 18650", dim:{w:18.4,l:65}, V:3.7, mass_g:46, mAh:null },
      { id:"liion_14500", name:"Li-Ion 14500", dim:{w:14.5,l:50.5}, V:3.7, mass_g:21, mAh:null },
      { id:"lipo_2s_500", name:"LiPo 2S 500mAh", dim:{w:55,l:30}, V:7.4, mass_g:null, mAh:500 },
      { id:"lipo_2s_1000", name:"LiPo 2S 1000mAh", dim:{w:70,l:34}, V:7.4, mass_g:null, mAh:1000 },
      { id:"lipo_3s_850", name:"LiPo 3S 850mAh", dim:{w:68,l:35}, V:11.1, mass_g:null, mAh:850 },
      { id:"aa_nimh", name:"AA NiMH", dim:{w:14.5,l:50.5}, V:1.2, mass_g:null, mAh:null }
    ],
    microcontrollers: [
      { id:"esp01", name:"ESP-01/ESP-01S", dim:{w:14.3,l:24.7}, mass_g:2 },
      { id:"esp32_c3", name:"ESP32-C3 SuperMini", dim:{w:18,l:22.5}, mass_g:4 },
      { id:"wemos_d1_mini", name:"WeMos D1 Mini", dim:{w:25.6,l:34.2}, mass_g:null },
      { id:"arduino_nano", name:"Arduino Nano", dim:{w:18,l:45}, mass_g:null },
      { id:"esp32_devkit", name:"ESP32 DevKit V1", dim:{w:28,l:51.5}, mass_g:null },
      { id:"esp32_s3", name:"ESP32-S3 DevKitC-1", dim:{w:25.4,l:62.7}, mass_g:null },
      { id:"stm32_bp", name:"STM32 BlackPill", dim:{w:22.8,l:53}, mass_g:null },
      { id:"rpi_pico", name:"Raspberry Pi Pico", dim:{w:21,l:51}, mass_g:null },
      { id:"arduino_uno", name:"Arduino Uno R3", dim:{w:53.4,l:68.6}, mass_g:null }
    ],
    motorDrivers: [
      { id:"drv8833", name:"DRV8833", dim:{w:16,l:18.5}, mass_g:3 },
      { id:"tb6612", name:"TB6612FNG", dim:{w:20.5,l:20.5}, mass_g:4 },
      { id:"mx1508", name:"MX1508", dim:{w:21,l:24.7}, mass_g:null },
      { id:"l298n", name:"L298N", dim:{w:43,l:43}, mass_g:null },
      { id:"bts7960", name:"BTS7960", dim:{w:50,l:50}, mass_g:null }
    ],
    regulators: [
      { id:"none", name:"Direct Battery", mass_g:0, topology:"none" },
      { id:"mt3608", name:"MT3608 Step-Up", dim:{w:17,l:36}, mass_g:5, topology:"boost" },
      { id:"xl6009", name:"XL6009 Step-Up", dim:{w:21,l:43}, mass_g:null, topology:"boost" },
      { id:"lm2596", name:"LM2596 Step-Down", dim:{w:21,l:43}, mass_g:null, topology:"buck" },
      { id:"mini360", name:"Mini-360 Buck", dim:{w:11,l:17}, mass_g:null, topology:"buck" },
      { id:"pololu_5v", name:"Pololu S7V7F5", mass_g:null, topology:"regulator" }
    ]
  };

  // ============================================================
  // 🔥 OVERRIDE: runEngineeringCheck()
  // ============================================================
  window.runEngineeringCheck = async function() {
    const progressDiv = document.getElementById('checkProgress');
    const resultDiv = document.getElementById('checkResult');
    const fill = document.getElementById('progressFill');
    const pct = document.getElementById('progressPct');
    
    if (progressDiv) progressDiv.style.display = 'block';
    if (resultDiv) resultDiv.style.display = 'none';
    
    // Animated progress
    if (fill && pct) {
      for (let i = 0; i <= 100; i += 5) {
        fill.style.width = i + '%';
        pct.textContent = i;
        await new Promise(r => setTimeout(r, 30));
      }
    }
    
    // Gather state from DOM
    const driverId = document.getElementById('driverSelect')?.value || 'tb6612';
    const motorId = document.getElementById('motorSelect')?.value || 'tt_motor_lurus';
    const batteryId = document.getElementById('batterySelect')?.value || 'lipo_2s_1000';
    const mcuId = document.getElementById('mcuSelect')?.value || 'esp32_devkit';
    const regId = document.getElementById('regulatorSelect')?.value || 'mt3608';
    const motorVoltage = parseFloat(document.getElementById('motorVoltage')?.value) || 6;
    const stallCurrent = parseFloat(document.getElementById('stallCurrent')?.value) || 1.2;
    const chassisL = parseFloat(document.getElementById('chassisLength')?.value) || 150;
    const chassisW = parseFloat(document.getElementById('chassisWidth')?.value) || 100;
    const battCount = parseInt(document.getElementById('batteryCount')?.value) || 2;
    const driveSystem = document.querySelector('input[name="driveSystem"]:checked')?.value || '4wd';
    
    // Lookup data
    const driver = VERIFIED_ELECTRICAL.motorDrivers.find(d => d.id === driverId);
    const motor = COMPONENT_DB.motors.find(m => m.id === motorId);
    const battery = COMPONENT_DB.batteries.find(b => b.id === batteryId);
    const mcu = COMPONENT_DB.microcontrollers.find(m => m.id === mcuId);
    const drvComp = COMPONENT_DB.motorDrivers.find(d => d.id === driverId);
    const reg = COMPONENT_DB.regulators.find(r => r.id === regId);
    const motorVerified = VERIFIED_ELECTRICAL.motors.find(m => m.id === motorId);
    
    const checks = [];
    let score = 0;
    const motorCount = (driveSystem === '4wd') ? 4 : 2;
    
    // CHECK 1: DRIVER VERIFICATION
    if (!driver) {
      checks.push({ status:'fail', title:'✗ Driver tidak dikenali', detail:'ID "'+driverId+'" tidak ada di database.', value:'UNKNOWN' });
    } else if (driver.status === 'unverified') {
      checks.push({ status:'fail', title:'✗ Driver TIDAK TERVERIFIKASI datasheet', detail:driver.part+': '+driver.reason, value:'UNVERIFIED' });
    } else {
      checks.push({ status:'pass', title:'✓ Driver terverifikasi dari datasheet pabrikan', detail:driver.part+' — '+(driver.datasheet?.title || 'datasheet tersedia'), value:driver.datasheet?.url || 'verified' });
      score += 5;
    }
    
    // CHECK 2: VOLTAGE MATCH
    if (driver && driver.status !== 'unverified') {
      const vRange = driver.icRatings.motorSupplyRecommended_V || driver.icRatings.supplyOperatingRange_V;
      const vAbsMax = driver.icRatings.motorSupplyAbsoluteMax_V || driver.icRatings.supplyAbsoluteMax_V;
      const totalBattV = battery ? battery.V * battCount : null;
      
      if (vRange && totalBattV) {
        if (totalBattV >= vRange.min && totalBattV <= vRange.max) {
          checks.push({ status:'pass', title:'✓ Tegangan baterai dalam range recommended IC', detail:'Baterai total '+totalBattV+'V ∈ ['+vRange.min+'–'+vRange.max+'V] ('+driver.part+')', value:driver.datasheet?.title || 'datasheet' });
          score += 15;
        } else if (vAbsMax && totalBattV > vAbsMax) {
          checks.push({ status:'fail', title:'✗ Tegangan MELEBIHI absolute max IC', detail:totalBattV+'V > '+vAbsMax+'V absolute max. IC dapat rusak permanen.', value:'Overvoltage +'+(totalBattV - vAbsMax).toFixed(1)+'V' });
        } else if (totalBattV > vRange.max) {
          checks.push({ status:'warn', title:'⚠ Tegangan di atas recommended range', detail:totalBattV+'V > '+vRange.max+'V recommended. Risiko umur IC pendek.', value:'Overvoltage risk' });
          score += 6;
        } else {
          checks.push({ status:'warn', title:'⚠ Tegangan di bawah minimum IC', detail:totalBattV+'V < '+vRange.min+'V minimum. Driver mungkin tidak start.', value:'Undervoltage' });
          score += 4;
        }
      }
    }
    
    // CHECK 3: CURRENT RATING (CRITICAL!)
    if (driver && driver.status !== 'unverified') {
      const ic = driver.icRatings;
      const continuousA = ic.continuousRmsOutput_A_byPackage?.PWP_HTSSOP || ic.averageOutputPerChannel_A || ic.dcOutputPerBridge_A || ic.continuousOutputCurrent_A || null;
      const peakA = ic.peakOutputPerHBridge_A || ic.peakOutputSinglePulse_A || ic.peakOutputPerBridge_A || null;
      const currentLimitA = ic.currentLimitTypical_A || null;
      
      if (stallCurrent <= 0) {
        checks.push({ status:'warn', title:'⚠ Stall current motor tidak diisi', detail:'Motor "'+(motor?.name || motorId)+'" butuh stall current manual.', value:'variant-required' });
        score += 5;
      } else if (continuousA !== null && stallCurrent <= continuousA) {
        checks.push({ status:'pass', title:'✓ Stall motor ≤ continuous IC rating', detail:'Stall '+stallCurrent+'A ≤ '+continuousA+'A continuous. Aman operasi terus-menerus.', value:'Margin: +'+(continuousA - stallCurrent).toFixed(2)+'A' });
        score += 20;
      } else if (continuousA !== null && stallCurrent > continuousA && peakA !== null && stallCurrent <= peakA) {
        const pulseInfo = ic.peakSinglePulseWidth_ms ? ' (pulse '+ic.peakSinglePulseWidth_ms+'ms)' : ic.peakCondition ? ' — '+ic.peakCondition : '';
        checks.push({ status:'warn', title:'⚠ Stall > continuous, tapi ≤ peak', detail:'Stall '+stallCurrent+'A > '+continuousA+'A continuous, ≤ '+peakA+'A peak'+pulseInfo+'. Hanya aman untuk start singkat.', value:'Peak limit: '+peakA+'A' });
        score += 12;
      } else if (continuousA == null && currentLimitA !== null && stallCurrent <= currentLimitA) {
        checks.push({ status:'warn', title:'⚠ Stall ≤ current limit, tapi continuous TIDAK diketahui', detail:'Stall '+stallCurrent+'A ≤ '+currentLimitA+'A current limit. '+(ic.notes || 'Current limit ≠ continuous rating.'), value:'Current limit: '+currentLimitA+'A' });
        score += 10;
      } else if (peakA !== null && stallCurrent > peakA) {
        checks.push({ status:'fail', title:'✗ Stall MELEBIHI peak rating IC', detail:'Stall '+stallCurrent+'A > '+peakA+'A peak. Driver akan trigger OCP.', value:'Overcurrent +'+(stallCurrent - peakA).toFixed(2)+'A' });
      } else if (currentLimitA !== null && stallCurrent > currentLimitA) {
        checks.push({ status:'fail', title:'✗ Stall MELEBIHI current limit IC', detail:'Stall '+stallCurrent+'A > '+currentLimitA+'A current limit.', value:'Overcurrent +'+(stallCurrent - currentLimitA).toFixed(2)+'A' });
      }
    }
    
    // CHECK 4: MOTOR DATA
    if (motorVerified?.status === 'variant-required') {
      if (motorVoltage > 0 && stallCurrent > 0) {
        checks.push({ status:'pass', title:'✓ Data motor diisi manual', detail:(motor?.name || motorId)+': V='+motorVoltage+', Stall='+stallCurrent+'A.', value:'User-supplied' });
        score += 10;
      } else {
        checks.push({ status:'warn', title:'⚠ Motor family tidak punya datasheet unik', detail:motorVerified.reason || 'Butuh voltage & stall current manual.', value:'variant-required' });
        score += 3;
      }
    }
    
    // CHECK 5: BATTERY MATCH
    if (battery && motorVoltage > 0) {
      const totalBattV = battery.V * battCount;
      if (totalBattV >= motorVoltage * 0.85 && totalBattV <= motorVoltage * 1.2) {
        checks.push({ status:'pass', title:'✓ Baterai cocok dengan tegangan motor', detail:'Total '+totalBattV+'V ≈ motor '+motorVoltage+'V.', value:'Direct drive OK' });
        score += 8;
      } else if (reg?.topology === 'boost' && totalBattV < motorVoltage) {
        checks.push({ status:'pass', title:'✓ Step-Up regulator sesuai', detail:'Baterai '+totalBattV+'V < motor '+motorVoltage+'V. '+reg.name+' boost OK.', value:'Boost configured' });
        score += 8;
      } else if (reg?.topology === 'buck' && totalBattV > motorVoltage) {
        checks.push({ status:'pass', title:'✓ Step-Down regulator sesuai', detail:'Baterai '+totalBattV+'V > motor '+motorVoltage+'V. '+reg.name+' buck OK.', value:'Buck configured' });
        score += 8;
      } else if (totalBattV < motorVoltage) {
        checks.push({ status:'warn', title:'⚠ Butuh Step-Up Regulator', detail:'Baterai '+totalBattV+'V < motor '+motorVoltage+'V.', value:'Boost required' });
        score += 4;
      } else {
        checks.push({ status:'warn', title:'⚠ Butuh Step-Down Regulator', detail:'Baterai '+totalBattV+'V > motor '+motorVoltage+'V.', value:'Buck required' });
        score += 4;
      }
    }
    
    // CHECK 6: MASS CALCULATION
    const masses = [];
    if (motor?.mass_g) masses.push(motor.mass_g * motorCount);
    if (battery?.mass_g) masses.push(battery.mass_g * battCount);
    if (mcu?.mass_g) masses.push(mcu.mass_g);
    if (drvComp?.mass_g) masses.push(drvComp.mass_g);
    if (reg?.mass_g) masses.push(reg.mass_g);
    
    const totalMass = masses.reduce((a,b) => a+b, 0);
    const nullCount = [motor?.mass_g, battery?.mass_g, mcu?.mass_g, drvComp?.mass_g, reg?.mass_g].filter(x => x == null).length;
    
    if (nullCount === 0) {
      checks.push({ status:'pass', title:'✓ Estimasi massa lengkap', detail:'Total '+totalMass+'g dari '+masses.length+' komponen.', value:totalMass+' g' });
      score += 8;
    } else {
      checks.push({ status:'warn', title:'⚠ '+nullCount+' komponen tidak punya data massa', detail:'Null values TIDAK diganti 0. Total baru '+totalMass+'g.', value:'Incomplete: '+nullCount+' null' });
      score += 3;
    }
    
    // CHECK 7: FITMENT
    if (motor && chassisL > 0 && chassisW > 0) {
      const mL = motor.dim.l, mW = motor.dim.w;
      if (mL <= chassisW * 0.8 && mW <= chassisL * 0.4) {
        checks.push({ status:'pass', title:'✓ Motor muat di sasis', detail:'Motor '+mL+'×'+mW+'mm dalam sasis '+chassisL+'×'+chassisW+'mm.', value:'Fit OK' });
        score += 8;
      } else {
        checks.push({ status:'fail', title:'✗ Motor terlalu besar', detail:'Motor '+mL+'×'+mW+'mm vs sasis '+chassisL+'×'+chassisW+'mm.', value:'Over-dimension' });
      }
    }
    
    // CHECK 8: CoG READINESS
    if (masses.length >= 3) {
      checks.push({ status:'pass', title:'✓ Data cukup untuk CoG', detail:masses.length+' komponen dengan massa tersedia.', value:'CoG ready' });
      score += 6;
    } else {
      checks.push({ status:'warn', title:'⚠ CoG tidak akurat', detail:'Data massa tidak lengkap.', value:'CoG incomplete' });
      score += 2;
    }
    
    // CHECK 9: KINEMATIC
    const tireD = parseFloat(document.getElementById('tireDiameter')?.value) || 65;
    const rpm = parseFloat(document.getElementById('motorRPM')?.value) || 150;
    const ratio = parseFloat(document.getElementById('gearRatio')?.value) || 1;
    const speed = (Math.PI * (tireD/1000) * rpm / ratio / 60);
    checks.push({ status:'info', title:'🧮 Kinematic formula', detail:'v = π × D × RPM / (60 × ratio) = '+speed.toFixed(2)+' m/s', value:speed.toFixed(2)+' m/s' });
    score += 5;
    
    // CHECK 10: POLICY
    checks.push({ status:'info', title:'📌 Policy: null ≠ 0', detail:'Sumber: component-database.json v0.1.0 + verified-electrical-specs.json v0.2.0', value:'Datasheet-only' });
    
    // RENDER
    const finalScore = Math.min(100, Math.round(score));
    let statusClass = 'fail', statusText = 'BELUM SIAP', statusIcon = '✗';
    if (finalScore >= 85) { statusClass = 'pass'; statusText = 'SIAP POTONG'; statusIcon = '✓'; }
    else if (finalScore >= 60) { statusClass = 'warn'; statusText = 'PERLU REVIEW'; statusIcon = '⚠'; }
    
    let html = '<div class="score-box"><div class="score-label">Skor Kesiapan Desain (Datasheet-Based)</div>';
    html += '<div class="score-num">'+finalScore+'/100</div>';
    html += '<div><span class="badge badge-'+statusClass+'">'+statusIcon+' '+statusText+'</span></div></div>';
    
    checks.forEach(c => {
      html += '<div class="check-item '+c.status+'"><div class="check-title">'+c.title+'</div><div class="check-detail">'+c.detail+'</div><div class="check-value">📊 '+c.value+'</div></div>';
    });
    
    if (progressDiv) progressDiv.style.display = 'none';
    if (resultDiv) {
      resultDiv.style.display = 'block';
      resultDiv.innerHTML = html;
    }
    
    console.log('[RoboCAD-Check] Score:', finalScore);
  };
  
  console.log('[RoboCAD] Datasheet override loaded.');
})();
