import { ObservationRow } from '../types/lab';

export interface EvaluationBadge {
  status: 'pass' | 'borderline' | 'fail' | 'info';
  label: string;
  detail: string;
}

export interface CalculatedTrialSummary {
  primaryMean: number | null;
  primaryStdDev: number | null;
  secondaryMetrics: { label: string; value: string; unit?: string }[];
  evaluation: EvaluationBadge;
  equationSteps: { title: string; substituted: string; result: string }[];
}

export interface LiveSimulationResult {
  readings: { label: string; value: number; unit: string; precision?: number }[];
  rowValues: Record<string, number>;
  interpretation: string;
  status: EvaluationBadge;
}

/**
 * Computes derived columns from measured row values for any given experiment.
 * Every equation follows standard IS / ASTM / MoRTH highway engineering procedures.
 */
export function computeRowDerived(expId: string, v: Record<string, number>): Record<string, number> {
  const n = (k: string, fallback = 0) => (Number.isFinite(v[k]) ? v[k] : fallback);

  switch (expId) {
    case 'exp-1': {
      // Los Angeles Abrasion (%) = ((W1 - W2) / W1) * 100
      // Aggregate Impact Value (%) = (B / A) * 100
      const w1 = Math.max(n('w1', 5000), 1);
      const w2 = Math.min(Math.max(n('w2', 0), 0), w1);
      const a = Math.max(n('a', 350), 1);
      const b = Math.min(Math.max(n('b', 0), 0), a);
      const abrasionValue = ((w1 - w2) / w1) * 100;
      const impactValue = (b / a) * 100;
      return {
        lossMass: w1 - w2,
        abrasionValue,
        impactValue,
      };
    }

    case 'exp-2': {
      // IS 2386 Part III: Wire basket method
      // Specific Gravity = W4 / (W3 - (W1 - W2))
      // Apparent Specific Gravity = W4 / (W4 - (W1 - W2))
      // Water Absorption (%) = ((W3 - W4) / W4) * 100
      const w1 = n('w1', 2800);
      const w2 = n('w2', 1500);
      const w3 = n('w3', 2020);
      const w4 = Math.max(n('w4', 2000), 1);
      const submergedAgg = w1 - w2;
      const denomBulk = Math.max(w3 - submergedAgg, 1);
      const denomApp = Math.max(w4 - submergedAgg, 1);
      return {
        submergedWeight: submergedAgg,
        specificGravity: w4 / denomBulk,
        apparentSpGr: w4 / denomApp,
        waterAbsorption: ((w3 - w4) / w4) * 100,
      };
    }

    case 'exp-3': {
      // IS 1203: Penetration value in tenths of mm (1 unit = 0.1 mm)
      const rInit = n('initialReading', 0);
      const rFinal = n('finalReading', 65);
      const penetration = Math.max(0, rFinal - rInit);
      return {
        penetrationValue: penetration,
        depthMm: penetration * 0.1,
      };
    }

    case 'exp-4': {
      // IS 1205: Softening Point (Ring & Ball)
      const t1 = n('ball1Temp', 48);
      const t2 = n('ball2Temp', 49);
      const meanSoftening = (t1 + t2) / 2;
      return {
        tempDiff: Math.abs(t1 - t2),
        softeningPoint: meanSoftening,
      };
    }

    case 'exp-5': {
      // IS 1208: Ductility of Bitumen (cm)
      const start = n('initialScale', 0);
      const brk = n('breakReading', 78);
      const ductility = Math.max(0, brk - start);
      return {
        ductilityValue: ductility,
      };
    }

    case 'exp-6': {
      // IS 1206: Tar / Saybolt Furol Viscometer
      // Time for 50 ml flow through orifice + kinematic viscosity approximation
      const t = Math.max(n('effluxTime', 40), 1);
      const orifice = n('orificeMm', 10);
      // Empirical kinematic viscosity conversion (cSt) for standard tar viscometer (10mm orifice)
      // At 10mm: v ≈ 4.08 * t (approx for viscous tars); for 4mm: v ≈ 0.25 * t
      const kinVisc = orifice >= 8 ? 4.05 * t : 2.16 * t - 180 / Math.max(t, 20);
      return {
        kinematicViscosity: Math.max(0, kinVisc),
        dynamicViscosity: Math.max(0, kinVisc * 1.02) / 100, // Poise approximation (rho ≈ 1.02 g/cm3)
      };
    }

    case 'exp-7': {
      // IS 1202: Specific Gravity Bottle (Pycnometer)
      // G = (C - A) / ((B - A) - (D - C))
      const a = n('wtEmpty', 30);
      const b = n('wtWater', 80);
      const c = n('wtBitumen', 55.5);
      const d = n('wtBitumenWater', 80.75);
      const massBitumen = Math.max(0, c - a);
      const massWaterDisplaced = Math.max((b - a) - (d - c), 0.001);
      const specificGravity = massBitumen / massWaterDisplaced;
      return {
        massBitumen,
        waterDisplaced: massWaterDisplaced,
        specificGravity,
        densityKgM3: specificGravity * 1000,
      };
    }

    case 'exp-8': {
      // Marshall Mix Design (ASTM D6927 / MoRTH)
      // Given bitumen % by total mix (pb), dry mass (wa), SSD mass (wssd), submerged mass (wsub),
      // stability dial reading (kN) corrected for specimen height, flow (mm)
      const pb = n('bitumenPct', 5.0);
      const wa = Math.max(n('wtAir', 1200), 1);
      const wssd = Math.max(n('wtSSD', 1204), wa + 0.1);
      const wsub = n('wtSubmerged', 694);
      const h = Math.max(n('heightMm', 63.5), 40);
      const rawStab = n('measuredStability', 12.0);
      const flow = n('flowMm', 3.1);

      // Standard correlation ratio from specimen height (reference 63.5 mm)
      const vol = Math.max(wssd - wsub, 100);
      const gmb = wa / vol; // Bulk specific gravity of mix (g/cc)
      // Approximate aggregate & bitumen SpGr (typical basalt/granite Gsb=2.70, Gb=1.02)
      const gsb = n('gsb', 2.70);
      const gb = n('gb', 1.02);
      const ps = 100 - pb;
      // Theoretical maximum specific gravity Gmm (assuming minor absorption ~0.5% effective Gse=2.72)
      const gse = gsb + 0.02;
      const gmm = 100 / (ps / gse + pb / gb);
      const vv = Math.max(0, ((gmm - gmb) / gmm) * 100);
      const vma = Math.max(0, 100 - (gmb * ps) / gsb);
      const vfb = vma > 0.1 ? Math.max(0, Math.min(100, ((vma - vv) / vma) * 100)) : 0;
      const corrFactor = Math.pow(63.5 / h, 1.35); // smooth approximation of ASTM D6927 height factor
      const correctedStability = rawStab * corrFactor;
      const marshallQuotient = flow > 0 ? correctedStability / flow : 0;

      return {
        volumeCc: vol,
        gmb,
        gmm,
        vv,
        vma,
        vfb,
        corrFactor,
        correctedStability,
        marshallQuotient,
      };
    }

    case 'exp-9': {
      // IS 6241: Static Immersion Stripping Test
      const totalParticles = Math.max(n('totalAreaPct', 100), 1);
      const strippedPct = Math.min(Math.max(n('strippedPct', 4), 0), totalParticles);
      const coatedPct = Math.max(0, 100 - strippedPct);
      return {
        retainedCoatingPct: coatedPct,
      };
    }

    case 'exp-10': {
      // ASTM D2172 / IRC:SP:11 Centrifuge Extractor
      // Bitumen % = ((W1 - (W2 + (W4 - W3))) / W1) * 100
      const w1 = Math.max(n('wtMix', 1000), 1); // Initial mix sample
      const w2 = n('wtDryAgg', 945); // Dry extracted aggregate in bowl
      const w3 = n('wtFilterBefore', 4.5); // Clean dry filter paper
      const w4 = Math.max(n('wtFilterAfter', 7.5), w3); // Filter paper + fines after extraction
      const finesOnFilter = Math.max(0, w4 - w3);
      const totalAggRecovered = w2 + finesOnFilter;
      const bitumenMass = Math.max(0, w1 - totalAggRecovered);
      const bitumenPct = (bitumenMass / w1) * 100;
      return {
        finesOnFilter,
        totalAggRecovered,
        bitumenMass,
        bitumenPct,
      };
    }

    default:
      return {};
  }
}

/**
 * Generates live physics-driven simulation output from interactive control parameters.
 */
export function computeLiveSimulation(
  expId: string,
  params: Record<string, number | string>
): LiveSimulationResult {
  const num = (k: string, d = 0) => {
    const val = Number(params[k]);
    return Number.isFinite(val) ? val : d;
  };
  const str = (k: string, d = '') => String(params[k] ?? d);

  switch (expId) {
    case 'exp-1': {
      const rockType = str('rockType', 'basalt');
      const revolutions = num('revolutions', 500);
      const chargeBalls = num('chargeBalls', 11);
      const dropCount = num('dropCount', 15);
      const sampleMass = num('sampleMass', 5000);
      const rockFactor: Record<string, { laBase: number; aivBase: number; desc: string }> = {
        basalt: { laBase: 14.2, aivBase: 12.5, desc: 'Hard dense basalt (high toughness)' },
        granite: { laBase: 22.8, aivBase: 18.6, desc: 'Medium-hard granite (suitable for surface & base)' },
        limestone: { laBase: 31.4, aivBase: 24.2, desc: 'Softer sedimentary limestone (moderate wear)' },
        quartzite: { laBase: 19.5, aivBase: 16.0, desc: 'Metamorphic quartzite (good abrasion resistance)' },
      };
      const rf = rockFactor[rockType] || rockFactor.basalt;
      const laPct = Math.min(65, Math.max(5, rf.laBase * (revolutions / 500) * (chargeBalls / 11)));
      const w2 = sampleMass * (1 - laPct / 100);
      const impactMassA = 350;
      const aivPct = Math.min(55, Math.max(4, rf.aivBase * (dropCount / 15)));
      const b = impactMassA * (aivPct / 100);
      const pass = laPct <= 30 && aivPct <= 24;
      const borderline = !pass && laPct <= 40 && aivPct <= 30;
      return {
        readings: [
          { label: 'LA Abrasion Value', value: laPct, unit: '%', precision: 2 },
          { label: 'Retained on 1.7 mm', value: w2, unit: 'g', precision: 0 },
          { label: 'Impact Value (AIV)', value: aivPct, unit: '%', precision: 2 },
          { label: 'Fines < 2.36 mm', value: b, unit: 'g', precision: 1 },
        ],
        rowValues: {
          w1: sampleMass,
          w2: Math.round(w2),
          a: impactMassA,
          b: Number(b.toFixed(1)),
        },
        interpretation: `${rf.desc}. At ${revolutions} revolutions with ${chargeBalls} steel spheres, LA abrasion is ${laPct.toFixed(1)}%; after ${dropCount} hammer blows, AIV is ${aivPct.toFixed(1)}%.`,
        status: pass
          ? { status: 'pass', label: 'Meets Surface Course Limit', detail: 'LA <= 30% and AIV <= 24% (MoRTH)' }
          : borderline
          ? { status: 'borderline', label: 'Base Course Only', detail: 'Acceptable for WBM/base; exceeds bituminous wearing course limit' }
          : { status: 'fail', label: 'Exceeds Wearing Limit', detail: 'Too weak/soft for heavy-traffic wearing course' },
      };
    }

    case 'exp-2': {
      const rockType = str('rockType', 'granite');
      const dryMass = num('dryMass', 2000);
      const soakHours = num('soakHours', 24);
      const tempC = num('waterTemp', 27);
      const rockProps: Record<string, { gs: number; absMax: number; label: string }> = {
        basalt: { gs: 2.86, absMax: 0.9, label: 'Dense basalt' },
        granite: { gs: 2.68, absMax: 0.65, label: 'Crushed granite' },
        limestone: { gs: 2.62, absMax: 1.65, label: 'Limestone' },
        sandstone: { gs: 2.48, absMax: 2.85, label: 'Porous sandstone' },
      };
      const rp = rockProps[rockType] || rockProps.granite;
      // Saturation factor approaches 1 exponentially by 24h
      const satFactor = 1 - Math.exp(-soakHours / 5.5);
      const absPct = rp.absMax * satFactor * (1 + (tempC - 27) * 0.004);
      const w3 = dryMass * (1 + absPct / 100);
      const basketSub = 1500;
      // W3 - (W1 - W2) = W4 / Gs  => W1 = basketSub + W3 - W4 / Gs
      const w1 = basketSub + w3 - dryMass / rp.gs;
      const appGs = dryMass / Math.max(dryMass - (w1 - basketSub), 1);
      const pass = absPct <= 2.0 && rp.gs >= 2.5;
      return {
        readings: [
          { label: 'Bulk Sp. Gravity', value: rp.gs, unit: '', precision: 3 },
          { label: 'Apparent Sp. Gravity', value: appGs, unit: '', precision: 3 },
          { label: 'Water Absorption', value: absPct, unit: '%', precision: 2 },
          { label: 'SSD Mass (W3)', value: w3, unit: 'g', precision: 1 },
        ],
        rowValues: {
          w1: Number(w1.toFixed(1)),
          w2: basketSub,
          w3: Number(w3.toFixed(1)),
          w4: dryMass,
        },
        interpretation: `${rp.label} after ${soakHours} h immersion at ${tempC} °C absorbs ${absPct.toFixed(2)}% moisture.`,
        status: pass
          ? { status: 'pass', label: 'Suitable for Highway Mixes', detail: 'Absorption <= 2.0% and Sp. Gr. >= 2.5 (MoRTH)' }
          : { status: 'fail', label: 'High Porosity Warning', detail: 'Water absorption exceeds 2.0%; higher bitumen demand likely' },
      };
    }

    case 'exp-3': {
      const grade = str('grade', 'VG30');
      const tempC = num('temperature', 25);
      const loadG = num('loadGrams', 100);
      const durationS = num('durationSec', 5);
      const basePen: Record<string, { pen25: number; label: string }> = {
        VG10: { pen25: 90, label: 'VG-10 (80/100 soft paving grade)' },
        VG20: { pen25: 72, label: 'VG-20 (60/70 moderate climate)' },
        VG30: { pen25: 62, label: 'VG-30 (50/70 standard highway grade)' },
        VG40: { pen25: 44, label: 'VG-40 (heavy traffic/hot climate)' },
      };
      const bg = basePen[grade] || basePen.VG30;
      // Exponential temperature sensitivity (~0.092 per °C, typical penetration index)
      const tempFactor = Math.exp(0.088 * (tempC - 25));
      const loadFactor = Math.pow(loadG / 100, 0.72);
      const timeFactor = Math.pow(durationS / 5, 0.34);
      const pen = Math.min(300, Math.max(5, bg.pen25 * tempFactor * loadFactor * timeFactor));
      const isStandard = Math.abs(tempC - 25) < 0.5 && loadG === 100 && durationS === 5;
      return {
        readings: [
          { label: 'Penetration Value', value: pen, unit: '0.1 mm', precision: 1 },
          { label: 'Needle Depth', value: pen * 0.1, unit: 'mm', precision: 2 },
          { label: 'Test Temperature', value: tempC, unit: '°C', precision: 1 },
          { label: 'Applied Load', value: loadG, unit: 'g', precision: 0 },
        ],
        rowValues: {
          initialReading: 0,
          finalReading: Number(pen.toFixed(1)),
          tempC,
        },
        interpretation: `${bg.label}: needle penetrates ${(pen * 0.1).toFixed(2)} mm (${pen.toFixed(1)} dmm) in ${durationS} s at ${tempC} °C.`,
        status: isStandard
          ? { status: 'pass', label: 'Standard IS 1203 Condition', detail: '25 °C · 100 g · 5 s reference test' }
          : { status: 'borderline', label: 'Non-Standard Condition', detail: 'Temperature, load, or time differs from IS 1203 (25 °C, 100 g, 5 s)' },
      };
    }

    case 'exp-4': {
      const grade = str('grade', 'VG30');
      const heatingRate = num('heatingRate', 5.0);
      const bathFluid = str('bathFluid', 'water');
      const baseSp: Record<string, { sp: number; label: string }> = {
        VG10: { sp: 43, label: 'VG-10 paving bitumen' },
        VG20: { sp: 46, label: 'VG-20 paving bitumen' },
        VG30: { sp: 49.5, label: 'VG-30 paving bitumen' },
        VG40: { sp: 54.5, label: 'VG-40 heavy-duty bitumen' },
        PMB: { sp: 63.0, label: 'Polymer Modified Bitumen (PMB-40)' },
      };
      const spInfo = baseSp[grade] || baseSp.VG30;
      // Faster heating slightly raises apparent softening point due to thermal lag
      const lag = (heatingRate - 5.0) * 0.85;
      const fluidAdj = bathFluid === 'glycerol' ? 0.6 : 0;
      const sp = spInfo.sp + lag + fluidAdj;
      const ball1 = sp - 0.3;
      const ball2 = sp + 0.3;
      const rateOk = heatingRate >= 4.5 && heatingRate <= 5.5;
      return {
        readings: [
          { label: 'Softening Point', value: sp, unit: '°C', precision: 1 },
          { label: 'Ball 1 Temp', value: ball1, unit: '°C', precision: 1 },
          { label: 'Ball 2 Temp', value: ball2, unit: '°C', precision: 1 },
          { label: 'Heating Rate', value: heatingRate, unit: '°C/min', precision: 1 },
        ],
        rowValues: {
          ball1Temp: Number(ball1.toFixed(1)),
          ball2Temp: Number(ball2.toFixed(1)),
        },
        interpretation: `${spInfo.label} softens and steel balls drop 25 mm at mean ${sp.toFixed(1)} °C in ${bathFluid} bath.`,
        status: rateOk
          ? { status: 'pass', label: 'Heating Rate Compliant', detail: 'Within IS 1205 tolerance of 5 ± 0.5 °C/min' }
          : { status: 'borderline', label: 'Thermal Lag Effect', detail: 'IS 1205 specifies 5 ± 0.5 °C/min heating rate' },
      };
    }

    case 'exp-5': {
      const grade = str('grade', 'VG30');
      const tempC = num('temperature', 27);
      const pullRate = num('pullRate', 5.0);
      const baseDuct: Record<string, number> = {
        VG10: 88,
        VG20: 78,
        VG30: 72,
        VG40: 54,
        aged: 28,
      };
      const base = baseDuct[grade] ?? 72;
      // Ductility increases with temp and slightly decreases if pulled too fast
      const duct = Math.min(110, Math.max(8, base * (1 + (tempC - 27) * 0.045) * Math.pow(5 / pullRate, 0.25)));
      const pass = duct >= 50;
      return {
        readings: [
          { label: 'Elongation at Break', value: duct, unit: 'cm', precision: 1 },
          { label: 'Bath Temperature', value: tempC, unit: '°C', precision: 1 },
          { label: 'Pull Rate', value: pullRate, unit: 'cm/min', precision: 1 },
        ],
        rowValues: {
          initialScale: 0,
          breakReading: Number(duct.toFixed(1)),
          tempC,
        },
        interpretation: `Bitumen thread stretches to ${duct.toFixed(1)} cm before rupture at ${tempC} °C (${pullRate} cm/min).`,
        status: pass
          ? { status: 'pass', label: 'Adequate Ductility', detail: 'Meets typical >= 50 cm requirement (IS 1208 / IS 73)' }
          : { status: 'fail', label: 'Low Ductility / Brittle', detail: 'Below 50 cm; indicates possible overheating or aging' },
      };
    }

    case 'exp-6': {
      const grade = str('grade', 'cutback');
      const tempC = num('temperature', 40);
      const orificeMm = num('orificeMm', 10);
      const baseTime40: Record<string, number> = {
        cutback: 38,
        roadTar: 62,
        emulsion: 24,
        VG10: 118,
      };
      const bt = baseTime40[grade] ?? 38;
      // Arrhenius-like viscosity reduction with temperature
      const tempFactor = Math.exp(-0.045 * (tempC - 40));
      // Poiseuille/orifice scaling roughly proportional to (d0 / d)^3.2
      const orificeFactor = Math.pow(10 / orificeMm, 2.2);
      const effluxTime = Math.min(350, Math.max(8, bt * tempFactor * orificeFactor));
      const kinVisc = orificeMm >= 8 ? 4.05 * effluxTime : 2.16 * effluxTime;
      return {
        readings: [
          { label: 'Efflux Time (50 ml)', value: effluxTime, unit: 's', precision: 1 },
          { label: 'Est. Kinematic Visc.', value: kinVisc, unit: 'cSt', precision: 1 },
          { label: 'Test Temperature', value: tempC, unit: '°C', precision: 1 },
          { label: 'Orifice Diameter', value: orificeMm, unit: 'mm', precision: 0 },
        ],
        rowValues: {
          effluxTime: Number(effluxTime.toFixed(1)),
          tempC,
          orificeMm,
        },
        interpretation: `At ${tempC} °C through a ${orificeMm} mm orifice, 50 ml flows out in ${effluxTime.toFixed(1)} s (~${kinVisc.toFixed(0)} cSt).`,
        status: effluxTime >= 15 && effluxTime <= 180
          ? { status: 'pass', label: 'Valid Efflux Range', detail: 'Clear, accurate stopwatch timing window (15–180 s)' }
          : { status: 'borderline', label: 'Adjust Temperature / Orifice', detail: 'Outside optimal measurement window; change orifice or bath temperature' },
      };
    }

    case 'exp-7': {
      const material = str('material', 'VG30');
      const tempC = num('temperature', 27);
      const bottleVol = num('bottleVol', 50);
      const baseGs: Record<string, { gs: number; label: string }> = {
        VG10: { gs: 1.01, label: 'VG-10 paving bitumen' },
        VG30: { gs: 1.028, label: 'VG-30 paving bitumen' },
        VG40: { gs: 1.042, label: 'VG-40 paving bitumen' },
        cutback: { gs: 0.965, label: 'Medium curing cutback bitumen' },
        tar: { gs: 1.18, label: 'Road tar (RT-3)' },
      };
      const bm = baseGs[material] || baseGs.VG30;
      const gs = bm.gs * (1 - (tempC - 27) * 0.00055);
      const wtEmpty = 30.0;
      const wtWater = wtEmpty + bottleVol * 0.9965;
      const massBit = bottleVol * 0.5 * gs; // half-filled pycnometer
      const wtBitumen = wtEmpty + massBit;
      const wtBitWater = wtBitumen + (bottleVol - bottleVol * 0.5) * 0.9965;
      const inRange = gs >= 0.97 && gs <= 1.06;
      return {
        readings: [
          { label: 'Specific Gravity (G)', value: gs, unit: '', precision: 3 },
          { label: 'Density', value: gs * 1000, unit: 'kg/m³', precision: 0 },
          { label: 'Mass of Bitumen', value: massBit, unit: 'g', precision: 2 },
          { label: 'Displaced Water', value: massBit / gs, unit: 'g', precision: 2 },
        ],
        rowValues: {
          wtEmpty: Number(wtEmpty.toFixed(2)),
          wtWater: Number(wtWater.toFixed(2)),
          wtBitumen: Number(wtBitumen.toFixed(2)),
          wtBitumenWater: Number(wtBitWater.toFixed(2)),
          tempC,
        },
        interpretation: `${bm.label} exhibits specific gravity ${gs.toFixed(3)} at ${tempC} °C.`,
        status: inRange
          ? { status: 'pass', label: 'Normal Paving Bitumen', detail: 'Within typical IS 73 range (0.97–1.06)' }
          : { status: 'info', label: 'Specialty Binder Range', detail: 'Typical for cutback (<0.97) or coal/road tar (>1.10)' },
      };
    }

    case 'exp-8': {
      const pb = num('bitumenPct', 5.0);
      const blows = num('blows', 75);
      const gsb = num('gsb', 2.70);
      const gb = 1.02;
      const ps = 100 - pb;
      // Realistic parabolic Marshall behavior centered near 5.2% OBC
      const obc = 5.25;
      const compFactor = 1 + (blows - 75) * 0.0022;
      const gmb = (2.388 - 0.042 * Math.pow(pb - 5.35, 2)) * compFactor;
      const gse = gsb + 0.02;
      const gmm = 100 / (ps / gse + pb / gb);
      const vv = Math.max(1.1, ((gmm - gmb) / gmm) * 100);
      const vma = Math.max(11.0, 100 - (gmb * ps) / gsb);
      const vfb = Math.min(92, Math.max(45, ((vma - vv) / vma) * 100));
      const stability = Math.max(5.5, (12.8 - 1.65 * Math.pow(pb - obc, 2)) * compFactor);
      const flow = Math.max(1.8, 2.25 + 0.62 * Math.pow(pb - 3.6, 1.35) / Math.sqrt(compFactor));
      const wa = 1200;
      const vol = wa / gmb;
      const wssd = wa + Math.max(1.2, vv * 0.6);
      const wsub = wssd - vol;
      const pass = stability >= 9.0 && flow >= 2.0 && flow <= 4.0 && vv >= 3.0 && vv <= 5.0 && vfb >= 65 && vfb <= 75;
      return {
        readings: [
          { label: 'Marshall Stability', value: stability, unit: 'kN', precision: 2 },
          { label: 'Flow Value', value: flow, unit: 'mm', precision: 2 },
          { label: 'Air Voids (Vv)', value: vv, unit: '%', precision: 2 },
          { label: 'Unit Weight (Gmb)', value: gmb, unit: 'g/cm³', precision: 3 },
        ],
        rowValues: {
          bitumenPct: pb,
          wtAir: wa,
          wtSSD: Number(wssd.toFixed(1)),
          wtSubmerged: Number(wsub.toFixed(1)),
          heightMm: 63.5,
          measuredStability: Number(stability.toFixed(2)),
          flowMm: Number(flow.toFixed(2)),
          gsb,
          gb,
        },
        interpretation: `At ${pb.toFixed(1)}% bitumen (${blows} blows/face): Stability ${stability.toFixed(2)} kN, Flow ${flow.toFixed(2)} mm, Air Voids ${vv.toFixed(2)}%, VFB ${vfb.toFixed(1)}%.`,
        status: pass
          ? { status: 'pass', label: 'Meets MoRTH BC Criteria', detail: 'Stability >= 9 kN, Flow 2–4 mm, Vv 3–5%, VFB 65–75%' }
          : { status: 'borderline', label: 'Outside Optimal Mix Band', detail: 'Test nearby bitumen contents (4.0–6.0%) to locate OBC' },
      };
    }

    case 'exp-9': {
      const aggType = str('aggType', 'granite');
      const binder = str('binderType', 'VG30');
      const hours = num('immersionHours', 24);
      const tempC = num('waterTemp', 40);
      const baseStrip: Record<string, number> = {
        granite: 4.5, // acidic silica-rich aggregate strips slightly more
        basalt: 2.2, // basic aggregate bonds strongly
        limestone: 1.5, // calcareous strong bond
        quartzite: 8.5, // hydrophilic high stripping potential
      };
      const binderMod: Record<string, number> = {
        VG30: 1.0,
        VG40: 0.78,
        PMB: 0.45,
        antistrip: 0.25,
      };
      const bs = baseStrip[aggType] ?? 4.5;
      const bm = binderMod[binder] ?? 1.0;
      const stripped = Math.min(42, Math.max(0.5, bs * bm * (hours / 24) * Math.pow(tempC / 40, 1.45)));
      const retained = 100 - stripped;
      const pass = stripped <= 5.0;
      return {
        readings: [
          { label: 'Stripping Value', value: stripped, unit: '%', precision: 1 },
          { label: 'Retained Coating', value: retained, unit: '%', precision: 1 },
          { label: 'Water Temp', value: tempC, unit: '°C', precision: 0 },
          { label: 'Immersion Time', value: hours, unit: 'h', precision: 0 },
        ],
        rowValues: {
          totalAreaPct: 100,
          strippedPct: Number(stripped.toFixed(1)),
          tempC,
          durationHours: hours,
        },
        interpretation: `After ${hours} h at ${tempC} °C, ${stripped.toFixed(1)}% of coated surface area stripped (${retained.toFixed(1)}% bitumen retained).`,
        status: pass
          ? { status: 'pass', label: 'Acceptable Adhesion', detail: 'Stripping <= 5% maximum limit (IS 6241 / MoRTH)' }
          : { status: 'fail', label: 'Anti-Stripping Agent Needed', detail: 'Stripping exceeds 5%; add amine additive or hydrated lime' },
      };
    }

    case 'exp-10': {
      const targetPb = num('targetBitumen', 5.2);
      const rpm = num('rpm', 3600);
      const washCycles = num('washCycles', 3);
      const sampleMass = num('sampleMass', 1000);
      // Extraction efficiency rises with wash cycles and RPM
      const eff = Math.min(1.0, (1 - Math.exp(-washCycles / 1.15)) * Math.min(1.0, rpm / 3200));
      const actualExtractedPb = targetPb * eff;
      const fines = sampleMass * 0.0032; // ~3.2 g fines trapped on filter paper
      const w3 = 4.5;
      const w4 = w3 + fines;
      const bitMass = sampleMass * (actualExtractedPb / 100);
      const w2 = sampleMass - bitMass - fines;
      const err = Math.abs(actualExtractedPb - targetPb);
      return {
        readings: [
          { label: 'Extracted Bitumen', value: actualExtractedPb, unit: '%', precision: 2 },
          { label: 'Binder Mass', value: bitMass, unit: 'g', precision: 1 },
          { label: 'Filter Fines (W4-W3)', value: fines, unit: 'g', precision: 2 },
          { label: 'Recovery Efficiency', value: eff * 100, unit: '%', precision: 1 },
        ],
        rowValues: {
          wtMix: sampleMass,
          wtDryAgg: Number(w2.toFixed(1)),
          wtFilterBefore: w3,
          wtFilterAfter: Number(w4.toFixed(2)),
        },
        interpretation: `Centrifuge extraction at ${rpm} RPM over ${washCycles} solvent washes recovers ${actualExtractedPb.toFixed(2)}% bitumen from the ${sampleMass} g mix sample.`,
        status: err <= 0.25
          ? { status: 'pass', label: 'Complete Extraction', detail: 'Matches target binder content within ±0.25% tolerance' }
          : { status: 'borderline', label: 'Incomplete Solvent Wash', detail: 'Increase wash cycles or centrifuge speed until effluent runs clear' },
      };
    }

    default:
      return {
        readings: [],
        rowValues: {},
        interpretation: '',
        status: { status: 'info', label: 'Ready', detail: '' },
      };
  }
}

function mean(arr: number[]): number | null {
  if (!arr.length) return null;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number | null {
  if (arr.length < 2) return null;
  const m = mean(arr)!;
  const variance = arr.reduce((s, x) => s + Math.pow(x - m, 2), 0) / (arr.length - 1);
  return Math.sqrt(variance);
}

/**
 * Generates aggregate statistical summary, substituted equations, and MoRTH/IS evaluation
 * from all rows recorded in an experiment's observation table.
 */
export function summarizeExperimentResults(
  expId: string,
  rows: ObservationRow[]
): CalculatedTrialSummary {
  if (!rows.length) {
    return {
      primaryMean: null,
      primaryStdDev: null,
      secondaryMetrics: [],
      evaluation: {
        status: 'info',
        label: 'No Trials Recorded',
        detail: 'Record readings from the simulation or add rows in the observation table to compute results.',
      },
      equationSteps: [],
    };
  }

  const derived = rows.map((r) => ({ row: r, calc: computeRowDerived(expId, r.values) }));
  const first = derived[0];

  switch (expId) {
    case 'exp-1': {
      const las = derived.map((d) => d.calc.abrasionValue);
      const aivs = derived.map((d) => d.calc.impactValue);
      const laMean = mean(las)!;
      const aivMean = mean(aivs)!;
      return {
        primaryMean: laMean,
        primaryStdDev: stdDev(las),
        secondaryMetrics: [
          { label: 'Mean Impact Value (AIV)', value: aivMean.toFixed(2), unit: '%' },
          { label: 'Max LA Recorded', value: Math.max(...las).toFixed(2), unit: '%' },
          { label: 'Trials', value: String(rows.length) },
        ],
        evaluation:
          laMean <= 30 && aivMean <= 24
            ? { status: 'pass', label: 'Passes Wearing Course Limits', detail: 'MoRTH specifies LA <= 30% and AIV <= 24% for bituminous wearing courses.' }
            : laMean <= 40 && aivMean <= 30
            ? { status: 'borderline', label: 'Suitable for Base Course', detail: 'Acceptable for WBM/granular base; exceeds wearing course limit.' }
            : { status: 'fail', label: 'Below Highway Specification', detail: 'Aggregate is too weak/soft for structural pavement courses.' },
        equationSteps: [
          {
            title: 'Los Angeles Abrasion Value (Trial 1)',
            substituted: `((${first.row.values.w1} - ${first.row.values.w2}) / ${first.row.values.w1}) × 100`,
            result: `${first.calc.abrasionValue.toFixed(2)} %`,
          },
          {
            title: 'Aggregate Impact Value (Trial 1)',
            substituted: `(${first.row.values.b} / ${first.row.values.a}) × 100`,
            result: `${first.calc.impactValue.toFixed(2)} %`,
          },
        ],
      };
    }

    case 'exp-2': {
      const gsList = derived.map((d) => d.calc.specificGravity);
      const absList = derived.map((d) => d.calc.waterAbsorption);
      const appList = derived.map((d) => d.calc.apparentSpGr);
      const gsMean = mean(gsList)!;
      const absMean = mean(absList)!;
      return {
        primaryMean: gsMean,
        primaryStdDev: stdDev(gsList),
        secondaryMetrics: [
          { label: 'Apparent Sp. Gravity', value: mean(appList)!.toFixed(3) },
          { label: 'Mean Water Absorption', value: absMean.toFixed(2), unit: '%' },
          { label: 'Trials', value: String(rows.length) },
        ],
        evaluation:
          absMean <= 2.0 && gsMean >= 2.5
            ? { status: 'pass', label: 'Meets MoRTH Limits', detail: 'Specific gravity >= 2.50 and water absorption <= 2.0%.' }
            : { status: 'fail', label: 'Outside Recommended Limit', detail: 'Water absorption exceeds 2.0% or density is below 2.50.' },
        equationSteps: [
          {
            title: 'Bulk Specific Gravity (Trial 1)',
            substituted: `${first.row.values.w4} / (${first.row.values.w3} - (${first.row.values.w1} - ${first.row.values.w2}))`,
            result: `${first.calc.specificGravity.toFixed(3)}`,
          },
          {
            title: 'Water Absorption (Trial 1)',
            substituted: `((${first.row.values.w3} - ${first.row.values.w4}) / ${first.row.values.w4}) × 100`,
            result: `${first.calc.waterAbsorption.toFixed(2)} %`,
          },
        ],
      };
    }

    case 'exp-3': {
      const pens = derived.map((d) => d.calc.penetrationValue);
      const pm = mean(pens)!;
      const gradeGuess = pm >= 80 ? 'VG-10 (80/100)' : pm >= 60 ? 'VG-30 / 60-70' : pm >= 40 ? 'VG-40 / 40-50' : 'Hard / Industrial Grade';
      return {
        primaryMean: pm,
        primaryStdDev: stdDev(pens),
        secondaryMetrics: [
          { label: 'Mean Depth', value: (pm * 0.1).toFixed(2), unit: 'mm' },
          { label: 'Estimated Grade', value: gradeGuess },
          { label: 'Range', value: `${Math.min(...pens).toFixed(1)}–${Math.max(...pens).toFixed(1)}`, unit: 'dmm' },
        ],
        evaluation: {
          status: 'pass',
          label: `Consistent with ${gradeGuess}`,
          detail: 'Mean penetration calculated across all recorded trials (IS 1203).',
        },
        equationSteps: [
          {
            title: 'Penetration Value (Trial 1)',
            substituted: `${first.row.values.finalReading} - ${first.row.values.initialReading}`,
            result: `${first.calc.penetrationValue.toFixed(1)} (0.1 mm units)`,
          },
        ],
      };
    }

    case 'exp-4': {
      const sps = derived.map((d) => d.calc.softeningPoint);
      const spMean = mean(sps)!;
      return {
        primaryMean: spMean,
        primaryStdDev: stdDev(sps),
        secondaryMetrics: [
          { label: 'Min Softening Temp', value: Math.min(...sps).toFixed(1), unit: '°C' },
          { label: 'Max Softening Temp', value: Math.max(...sps).toFixed(1), unit: '°C' },
          { label: 'Trials', value: String(rows.length) },
        ],
        evaluation:
          spMean >= 45
            ? { status: 'pass', label: 'Meets Paving Grade Spec', detail: 'IS 73 requires min softening point 40–50 °C depending on VG grade.' }
            : { status: 'borderline', label: 'Low Softening Point', detail: 'Verify climate suitability; softer binder prone to summer bleeding.' },
        equationSteps: [
          {
            title: 'Mean Softening Point (Trial 1)',
            substituted: `(${first.row.values.ball1Temp} + ${first.row.values.ball2Temp}) / 2`,
            result: `${first.calc.softeningPoint.toFixed(1)} °C`,
          },
        ],
      };
    }

    case 'exp-5': {
      const ducts = derived.map((d) => d.calc.ductilityValue);
      const dm = mean(ducts)!;
      return {
        primaryMean: dm,
        primaryStdDev: stdDev(ducts),
        secondaryMetrics: [
          { label: 'Minimum Trial', value: Math.min(...ducts).toFixed(1), unit: 'cm' },
          { label: 'Maximum Trial', value: Math.max(...ducts).toFixed(1), unit: 'cm' },
          { label: 'Trials', value: String(rows.length) },
        ],
        evaluation:
          dm >= 50
            ? { status: 'pass', label: 'Meets Ductility Requirement', detail: 'IS 1208 / IS 73 minimum 40–75 cm depending on VG grade.' }
            : { status: 'fail', label: 'Below Recommended Ductility', detail: 'Binder may crack under repeated tensile pavement flexure.' },
        equationSteps: [
          {
            title: 'Ductility Elongation (Trial 1)',
            substituted: `${first.row.values.breakReading} - ${first.row.values.initialScale}`,
            result: `${first.calc.ductilityValue.toFixed(1)} cm`,
          },
        ],
      };
    }

    case 'exp-6': {
      const times = derived.map((d) => d.row.values.effluxTime);
      const kvs = derived.map((d) => d.calc.kinematicViscosity);
      const tm = mean(times)!;
      return {
        primaryMean: tm,
        primaryStdDev: stdDev(times),
        secondaryMetrics: [
          { label: 'Mean Kinematic Visc.', value: mean(kvs)!.toFixed(1), unit: 'cSt' },
          { label: 'Trials', value: String(rows.length) },
        ],
        evaluation: {
          status: 'pass',
          label: 'Flow Consistency Measured',
          detail: 'Compare against specified grade viscosity window at standard test temperature.',
        },
        equationSteps: [
          {
            title: 'Approximate Kinematic Viscosity (Trial 1)',
            substituted: `k × ${first.row.values.effluxTime} s (orifice ${first.row.values.orificeMm} mm)`,
            result: `${first.calc.kinematicViscosity.toFixed(1)} cSt`,
          },
        ],
      };
    }

    case 'exp-7': {
      const gsList = derived.map((d) => d.calc.specificGravity);
      const gm = mean(gsList)!;
      return {
        primaryMean: gm,
        primaryStdDev: stdDev(gsList),
        secondaryMetrics: [
          { label: 'Mean Density', value: (gm * 1000).toFixed(0), unit: 'kg/m³' },
          { label: 'Trials', value: String(rows.length) },
        ],
        evaluation:
          gm >= 0.97 && gm <= 1.06
            ? { status: 'pass', label: 'Pure Paving Bitumen Range', detail: 'Typical IS 73 range is 0.97–1.06 (no heavy mineral contamination).' }
            : { status: 'info', label: 'Non-Standard Range', detail: 'Values >1.06 may indicate mineral filler or road tar.' },
        equationSteps: [
          {
            title: 'Specific Gravity (Trial 1)',
            substituted: `(${first.row.values.wtBitumen} - ${first.row.values.wtEmpty}) / ((${first.row.values.wtWater} - ${first.row.values.wtEmpty}) - (${first.row.values.wtBitumenWater} - ${first.row.values.wtBitumen}))`,
            result: `${first.calc.specificGravity.toFixed(3)}`,
          },
        ],
      };
    }

    case 'exp-8': {
      const stabs = derived.map((d) => d.calc.correctedStability);
      const maxIdx = stabs.indexOf(Math.max(...stabs));
      const peakPb = derived[maxIdx].row.values.bitumenPct;
      const gmbList = derived.map((d) => d.calc.gmb);
      const maxGmbIdx = gmbList.indexOf(Math.max(...gmbList));
      const gmbPb = derived[maxGmbIdx].row.values.bitumenPct;
      // Approximate 4% air voids bitumen content
      const closestVv4 = derived.reduce((best, cur) =>
        Math.abs(cur.calc.vv - 4.0) < Math.abs(best.calc.vv - 4.0) ? cur : best
      );
      const obc = (peakPb + gmbPb + closestVv4.row.values.bitumenPct) / 3;
      const maxStab = Math.max(...stabs);
      return {
        primaryMean: obc,
        primaryStdDev: null,
        secondaryMetrics: [
          { label: 'Peak Stability', value: maxStab.toFixed(2), unit: 'kN' },
          { label: 'Pb @ Peak Density', value: gmbPb.toFixed(2), unit: '%' },
          { label: 'Pb @ ~4% Air Voids', value: closestVv4.row.values.bitumenPct.toFixed(2), unit: '%' },
        ],
        evaluation:
          maxStab >= 9.0
            ? { status: 'pass', label: `Estimated OBC ≈ ${obc.toFixed(2)}%`, detail: 'Peak Marshall stability meets MoRTH >= 9.0 kN criterion for Bituminous Concrete.' }
            : { status: 'fail', label: 'Low Stability Mix', detail: 'Peak stability below 9.0 kN; optimize aggregate gradation or binder grade.' },
        equationSteps: [
          {
            title: 'Bulk Sp. Gravity Gmb (Trial 1)',
            substituted: `${first.row.values.wtAir} / (${first.row.values.wtSSD} - ${first.row.values.wtSubmerged})`,
            result: `${first.calc.gmb.toFixed(3)} g/cm³`,
          },
          {
            title: 'Air Voids Vv (Trial 1)',
            substituted: `((${first.calc.gmm.toFixed(3)} - ${first.calc.gmb.toFixed(3)}) / ${first.calc.gmm.toFixed(3)}) × 100`,
            result: `${first.calc.vv.toFixed(2)} %`,
          },
          {
            title: 'Optimum Bitumen Content (Average)',
            substituted: `(${peakPb.toFixed(2)} + ${gmbPb.toFixed(2)} + ${closestVv4.row.values.bitumenPct.toFixed(2)}) / 3`,
            result: `${obc.toFixed(2)} %`,
          },
        ],
      };
    }

    case 'exp-9': {
      const strips = derived.map((d) => d.row.values.strippedPct);
      const sm = mean(strips)!;
      return {
        primaryMean: sm,
        primaryStdDev: stdDev(strips),
        secondaryMetrics: [
          { label: 'Retained Coating', value: (100 - sm).toFixed(1), unit: '%' },
          { label: 'Trials', value: String(rows.length) },
        ],
        evaluation:
          sm <= 5.0
            ? { status: 'pass', label: 'Passes Adhesion Criterion', detail: 'IS 6241 / MoRTH maximum stripping value is 5%.' }
            : { status: 'fail', label: 'High Stripping Risk', detail: 'Moisture damage risk; specify anti-stripping additive.' },
        equationSteps: [
          {
            title: 'Retained Bitumen Coating (Trial 1)',
            substituted: `100 - ${first.row.values.strippedPct}`,
            result: `${first.calc.retainedCoatingPct.toFixed(1)} %`,
          },
        ],
      };
    }

    case 'exp-10': {
      const pbs = derived.map((d) => d.calc.bitumenPct);
      const pm = mean(pbs)!;
      return {
        primaryMean: pm,
        primaryStdDev: stdDev(pbs),
        secondaryMetrics: [
          { label: 'Mean Binder Mass', value: mean(derived.map((d) => d.calc.bitumenMass))!.toFixed(1), unit: 'g' },
          { label: 'Mean Filter Fines', value: mean(derived.map((d) => d.calc.finesOnFilter))!.toFixed(2), unit: 'g' },
        ],
        evaluation:
          pm >= 4.0 && pm <= 6.5
            ? { status: 'pass', label: 'Typical HMA Binder Range', detail: 'Recovered bitumen content aligns with standard bituminous concrete / DBM mixes (4.0–6.5%).' }
            : { status: 'borderline', label: 'Verify Against Job Mix', detail: 'Check design job-mix formula tolerance (±0.3%).' },
        equationSteps: [
          {
            title: 'Bitumen Content % (Trial 1)',
            substituted: `((${first.row.values.wtMix} - (${first.row.values.wtDryAgg} + (${first.row.values.wtFilterAfter} - ${first.row.values.wtFilterBefore}))) / ${first.row.values.wtMix}) × 100`,
            result: `${first.calc.bitumenPct.toFixed(2)} %`,
          },
        ],
      };
    }

    default:
      return {
        primaryMean: null,
        primaryStdDev: null,
        secondaryMetrics: [],
        evaluation: { status: 'info', label: 'Complete', detail: '' },
        equationSteps: [],
      };
  }
}
