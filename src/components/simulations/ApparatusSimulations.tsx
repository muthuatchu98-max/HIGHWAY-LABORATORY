import { LiveSimulationResult } from '../../utils/calculations';

interface Props {
  expId: string;
  params: Record<string, number | string>;
  result: LiveSimulationResult;
  progress: number; // 0 to 1 animation cycle
  isRunning: boolean;
}

const NAVY = '#0f2942';
const TEAL = '#0d9488';
const SLATE_LINE = '#94a3b8';
const BITUMEN = '#18181b';
const WATER = '#bae6fd';
const BRASS = '#c29244';

export function ApparatusSimulationCanvas({ expId, params, result, progress, isRunning }: Props) {
  const num = (k: string, d = 0) => {
    const v = Number(params[k]);
    return Number.isFinite(v) ? v : d;
  };

  switch (expId) {
    case 'exp-1': {
      const revs = num('revolutions', 500);
      const balls = num('chargeBalls', 11);
      const blows = num('dropCount', 15);
      const drumAngle = progress * 720 * (revs / 500);
      const currentRev = Math.round(progress * revs);
      // Impact hammer oscillates sharply for drop cycles
      const blowPhase = (progress * Math.min(blows, 12)) % 1;
      const hammerY = isRunning
        ? blowPhase < 0.55
          ? 20 + (1 - blowPhase / 0.55) * 60
          : 20 + Math.pow((blowPhase - 0.55) / 0.45, 2) * 86
        : 28;
      const currentBlow = Math.min(blows, Math.round(progress * blows));
      const laPct = result.readings[0]?.value ?? 0;

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Los Angeles Abrasion Drum and Aggregate Impact Tester simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          {/* Subtle grid */}
          <path d="M0 265 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Left: Los Angeles Abrasion Drum */}
          <text x="175" y="28" textAnchor="middle" fill={NAVY} fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            Los Angeles Abrasion Drum
          </text>
          {/* Support A-frames */}
          <path d="M85 265 L125 148 M265 265 L225 148 M75 265 H100 M250 265 H275" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
          <rect x="120" y="138" width="14" height="22" rx="2" fill="#334155" />
          <rect x="216" y="138" width="14" height="22" rx="2" fill="#334155" />

          {/* Rotating Drum */}
          <g transform={`translate(175 148) rotate(${drumAngle})`}>
            <circle cx="0" cy="0" r="78" fill="#e2e8f0" stroke={NAVY} strokeWidth="6" />
            <circle cx="0" cy="0" r="69" fill="#f1f5f9" stroke="#64748b" strokeWidth="1" />
            {/* Internal lifting shelf */}
            <rect x="52" y="-4" width="18" height="8" rx="1" fill={NAVY} />
            {/* Steel balls (charge) */}
            {Array.from({ length: Math.min(balls, 12) }).map((_, i) => {
              const a = (i / balls) * Math.PI * 1.3 + 0.8;
              const r = 46 - (i % 3) * 11;
              return (
                <circle
                  key={`b-${i}`}
                  cx={Math.cos(a) * r}
                  cy={Math.sin(a) * r}
                  r="6.5"
                  fill="#475569"
                  stroke="#1e293b"
                  strokeWidth="1"
                />
              );
            })}
            {/* Aggregate pebbles */}
            {Array.from({ length: 10 }).map((_, i) => {
              const a = (i / 10) * Math.PI * 1.45 + 0.4;
              const r = 34 + (i % 2) * 16;
              return (
                <rect
                  key={`a-${i}`}
                  x={Math.cos(a) * r - 5}
                  y={Math.sin(a) * r - 4}
                  width="10"
                  height="8"
                  rx="2.5"
                  fill="#a8a29e"
                  stroke="#57534e"
                  strokeWidth="0.8"
                  transform={`rotate(${i * 37} ${Math.cos(a) * r} ${Math.sin(a) * r})`}
                />
              );
            })}
            <circle cx="0" cy="0" r="8" fill={NAVY} />
          </g>

          {/* Drum Readout */}
          <rect x="103" y="274" width="144" height="24" rx="4" fill="#ffffff" stroke="#cbd5e1" />
          <text x="175" y="290" textAnchor="middle" fill={NAVY} fontSize="11" fontFamily="IBM Plex Mono, monospace">
            {currentRev}/{revs} rev · LA {laPct.toFixed(1)}%
          </text>

          {/* Divider */}
          <line x1="360" y1="24" x2="360" y2="255" stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="4 4" />

          {/* Right: Aggregate Impact Tester */}
          <text x="500" y="28" textAnchor="middle" fill={NAVY} fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            Aggregate Impact Tester
          </text>
          {/* Base plate */}
          <rect x="425" y="246" width="150" height="19" rx="2" fill="#334155" />
          {/* Twin vertical guide rods */}
          <rect x="454" y="48" width="6" height="198" fill="#94a3b8" />
          <rect x="540" y="48" width="6" height="198" fill="#94a3b8" />
          <rect x="444" y="44" width="112" height="10" rx="2" fill={NAVY} />

          {/* Drop height dimension */}
          <line x1="566" y1="90" x2="566" y2="210" stroke={TEAL} strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="574" y="152" fill={TEAL} fontSize="10" fontFamily="IBM Plex Mono, monospace">380 mm</text>

          {/* Steel Cup */}
          <path d="M472 206 H528 V246 H472 Z" fill="#64748b" stroke={NAVY} strokeWidth="2" />
          {/* Compacted aggregate inside cup */}
          {Array.from({ length: 7 }).map((_, i) => (
            <circle
              key={`c-${i}`}
              cx={482 + (i % 4) * 11}
              cy={236 - Math.floor(i / 4) * 9 + (blowPhase > 0.9 ? 2 : 0)}
              r="5"
              fill={laPct > 30 ? '#d6d3d1' : '#78716c'}
              stroke="#44403c"
              strokeWidth="0.7"
            />
          ))}

          {/* Moving 14 kg Hammer */}
          <g transform={`translate(0 ${hammerY})`}>
            <rect x="466" y="34" width="68" height="44" rx="3" fill={NAVY} stroke="#0f172a" strokeWidth="1.5" />
            <rect x="488" y="78" width="24" height="12" rx="1" fill="#334155" />
            <text x="500" y="60" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
              14 kg
            </text>
          </g>

          {/* Impact readout */}
          <rect x="428" y="274" width="144" height="24" rx="4" fill="#ffffff" stroke="#cbd5e1" />
          <text x="500" y="290" textAnchor="middle" fill={NAVY} fontSize="11" fontFamily="IBM Plex Mono, monospace">
            {currentBlow}/{blows} blows · AIV {(result.readings[2]?.value ?? 0).toFixed(1)}%
          </text>
        </svg>
      );
    }

    case 'exp-2': {
      const absPct = result.readings[2]?.value ?? 0;
      const gs = result.readings[0]?.value ?? 2.68;
      const w3 = result.readings[3]?.value ?? 2013;
      const soakH = num('soakHours', 24);
      const bobY = isRunning ? Math.sin(progress * Math.PI * 6) * 4 : 0;

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Aggregate Water Absorption and Specific Gravity wire basket simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          <path d="M0 265 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Digital Overhead Balance */}
          <rect x="220" y="20" width="200" height="44" rx="5" fill="#1e293b" stroke={NAVY} strokeWidth="2" />
          <rect x="242" y="30" width="156" height="24" rx="3" fill="#0f172a" />
          <text x="320" y="46" textAnchor="middle" fill="#2dd4bf" fontSize="13" fontFamily="IBM Plex Mono, monospace">
            W = {w3.toFixed(1)} g (SSD)
          </text>

          {/* Suspension wire */}
          <line x1="320" y1="64" x2="320" y2={122 + bobY} stroke="#475569" strokeWidth="2" />

          {/* Water Tank */}
          <rect x="190" y="106" width="260" height="158" rx="4" fill="#e0f2fe" stroke={NAVY} strokeWidth="2.5" />
          <rect x="192" y="128" width="256" height="134" fill={WATER} opacity="0.55" />
          {/* Waterline ripple */}
          <path d="M192 128 Q256 123 320 128 T448 128" fill="none" stroke="#0284c7" strokeWidth="1.8" />

          {/* Wire Basket + Aggregates */}
          <g transform={`translate(0 ${bobY})`}>
            <path d="M250 122 L320 100 L390 122" fill="none" stroke="#475569" strokeWidth="2" />
            <rect x="250" y="152" width="140" height="76" rx="4" fill="none" stroke="#334155" strokeWidth="2.5" />
            {/* Wire mesh grid */}
            <path d="M270 152 V228 M290 152 V228 M310 152 V228 M330 152 V228 M350 152 V228 M370 152 V228 M250 172 H390 M250 192 H390 M250 212 H390" stroke="#64748b" strokeWidth="1" opacity="0.7" />
            {/* Submerged aggregates */}
            {[
              [275, 206, 15], [305, 208, 13], [336, 205, 16], [365, 208, 13],
              [288, 184, 14], [320, 186, 15], [352, 184, 14],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#78716c" stroke="#44403c" strokeWidth="1.2" opacity="0.9" />
            ))}
          </g>

          {/* Rising saturation air bubbles */}
          {Array.from({ length: 6 }).map((_, i) => {
            const by = 200 - ((progress * 140 + i * 28) % 72);
            return (
              <circle
                key={`bub-${i}`}
                cx={275 + i * 19}
                cy={by}
                r={2 + (i % 2)}
                fill="#ffffff"
                opacity={isRunning ? 0.85 : 0.4}
              />
            );
          })}

          {/* Side Metric Callouts */}
          <text x="58" y="138" fill={NAVY} fontSize="11" fontWeight="600">Water Bath</text>
          <text x="58" y="156" fill={TEAL} fontSize="13" fontFamily="IBM Plex Mono, monospace">{num('waterTemp', 27)} °C</text>
          <text x="58" y="182" fill={NAVY} fontSize="11" fontWeight="600">Soak Duration</text>
          <text x="58" y="200" fill={TEAL} fontSize="13" fontFamily="IBM Plex Mono, monospace">{soakH} h</text>

          <text x="478" y="138" fill={NAVY} fontSize="11" fontWeight="600">Bulk Sp. Gravity</text>
          <text x="478" y="158" fill={NAVY} fontSize="16" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{gs.toFixed(3)}</text>
          <text x="478" y="190" fill={NAVY} fontSize="11" fontWeight="600">Water Absorption</text>
          <text x="478" y="210" fill={absPct > 2 ? '#dc2626' : TEAL} fontSize="16" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{absPct.toFixed(2)}%</text>
        </svg>
      );
    }

    case 'exp-3': {
      const pen = result.readings[0]?.value ?? 62;
      const tempC = num('temperature', 25);
      // Needle descends proportionally to penetration (max visual drop 48px)
      const currentPen = pen * progress;
      const needleDrop = Math.min(48, (currentPen / 150) * 48);
      const dialAngle = (currentPen / 400) * 360 * 3; // dial rotation

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Bitumen Penetrometer simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          <path d="M0 268 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Stand Base & Pillar */}
          <rect x="190" y="248" width="240" height="20" rx="3" fill="#334155" />
          <rect x="206" y="34" width="16" height="214" fill="#64748b" />
          <rect x="206" y="42" width="150" height="14" rx="2" fill={NAVY} />

          {/* Dial Gauge */}
          <circle cx="330" cy="84" r="38" fill="#ffffff" stroke={NAVY} strokeWidth="3.5" />
          <circle cx="330" cy="84" r="31" fill="none" stroke="#cbd5e1" strokeDasharray="2 5" strokeWidth="3" />
          <g transform={`translate(330 84) rotate(${dialAngle})`}>
            <line x1="0" y1="6" x2="0" y2="-27" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="0" cy="0" r="3.5" fill={NAVY} />
          </g>
          <text x="330" y="106" textAnchor="middle" fill="#475569" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">0.1 mm/div</text>

          {/* Plunger + 100g Brass Weight + Needle */}
          <g transform={`translate(0 ${needleDrop})`}>
            <rect x="313" y="128" width="34" height="18" rx="2" fill={BRASS} stroke="#78350f" strokeWidth="1" />
            <text x="330" y="140" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{num('loadGrams', 100)}g</text>
            <rect x="326" y="146" width="8" height="32" fill="#94a3b8" />
            {/* Fine steel needle */}
            <polygon points="328,178 332,178 330,214" fill="#1e293b" />
          </g>

          {/* Water Transfer Dish */}
          <rect x="248" y="192" width="164" height="56" rx="3" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" opacity="0.85" />
          {/* Metal Bitumen Sample Cup */}
          <rect x="278" y="206" width="104" height="42" rx="2" fill="#94a3b8" stroke={NAVY} strokeWidth="2" />
          {/* Glossy Bitumen Surface */}
          <rect x="282" y="212" width="96" height="33" fill={BITUMEN} />
          <line x1="286" y1="216" x2="365" y2="216" stroke="#52525b" strokeWidth="1.5" opacity="0.7" />

          {/* Digital Readout Card */}
          <rect x="446" y="88" width="160" height="106" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="462" y="112" fill="#64748b" fontSize="11">Penetration</text>
          <text x="462" y="138" fill={NAVY} fontSize="24" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {currentPen.toFixed(1)}
          </text>
          <text x="538" y="138" fill="#64748b" fontSize="11" fontFamily="IBM Plex Mono, monospace">dmm</text>
          <text x="462" y="162" fill={TEAL} fontSize="12" fontFamily="IBM Plex Mono, monospace">
            {(currentPen * 0.1).toFixed(2)} mm depth
          </text>
          <text x="462" y="182" fill="#475569" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            Bath: {tempC.toFixed(1)} °C · t={(progress * num('durationSec', 5)).toFixed(1)}s
          </text>

          {/* Left Spec label */}
          <text x="42" y="120" fill={NAVY} fontSize="11" fontWeight="600">Standard Test</text>
          <text x="42" y="138" fill="#475569" fontSize="11" fontFamily="IBM Plex Mono, monospace">25 °C · 100 g · 5 s</text>
        </svg>
      );
    }

    case 'exp-4': {
      const sp = result.readings[0]?.value ?? 49.5;
      const startTemp = params.bathFluid === 'glycerol' ? 35 : 5;
      const curTemp = startTemp + (sp + 6 - startTemp) * progress;
      const sag = Math.max(0, Math.min(1, (curTemp - (sp - 6)) / 6));
      const dropPx = Math.pow(sag, 2) * 58;
      const thermHeight = Math.min(120, Math.max(12, ((curTemp - 0) / 100) * 120));

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Ring and Ball Softening Point apparatus simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />

          {/* Hotplate Base */}
          <rect x="190" y="252" width="220" height="28" rx="4" fill="#334155" />
          <rect x="215" y="244" width="170" height="8" rx="2" fill={isRunning ? '#ea580c' : '#64748b'} />

          {/* Glass Beaker */}
          <rect x="215" y="68" width="170" height="176" rx="4" fill="#e0f2fe" stroke={NAVY} strokeWidth="2.5" opacity="0.65" />
          {/* Heating liquid */}
          <rect x="217" y="96" width="166" height="146" fill={params.bathFluid === 'glycerol' ? '#fef3c7' : WATER} opacity="0.6" />

          {/* Support rods & bottom reference plate */}
          <line x1="234" y1="68" x2="234" y2="218" stroke="#475569" strokeWidth="3" />
          <line x1="366" y1="68" x2="366" y2="218" stroke="#475569" strokeWidth="3" />
          <rect x="234" y="216" width="132" height="5" fill="#475569" />

          {/* Upper ring holder */}
          <rect x="234" y="148" width="132" height="4" fill={BRASS} />
          {/* Two brass rings */}
          <rect x="250" y="144" width="32" height="10" rx="1" fill={BRASS} stroke="#78350f" strokeWidth="1" />
          <rect x="318" y="144" width="32" height="10" rx="1" fill={BRASS} stroke="#78350f" strokeWidth="1" />

          {/* Sagging Bitumen Membranes + Steel Balls */}
          {[266, 334].map((cx, idx) => {
            const d = idx === 1 ? Math.max(0, dropPx - 2) : dropPx;
            return (
              <g key={idx}>
                <path
                  d={`M ${cx - 12} 148 Q ${cx} ${156 + d * 1.15} ${cx + 12} 148 Z`}
                  fill={BITUMEN}
                />
                <circle cx={cx} cy={140 + d} r="7.5" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
              </g>
            );
          })}

          {/* Thermometer */}
          <rect x="296" y="26" width="8" height="145" rx="4" fill="#ffffff" stroke="#475569" strokeWidth="1.5" />
          <circle cx="300" cy="172" r="7" fill="#dc2626" />
          <rect x="298.5" y={172 - thermHeight} width="3" height={thermHeight} fill="#dc2626" />

          {/* 25 mm Clearance Label */}
          <line x1="398" y1="154" x2="398" y2="216" stroke={TEAL} strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="406" y="188" fill={TEAL} fontSize="10" fontFamily="IBM Plex Mono, monospace">25 mm drop</text>

          {/* Digital Temp Card */}
          <rect x="448" y="88" width="158" height="96" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="464" y="112" fill="#64748b" fontSize="11">Bath Temperature</text>
          <text x="464" y="140" fill={curTemp >= sp ? '#dc2626' : NAVY} fontSize="24" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {curTemp.toFixed(1)} °C
          </text>
          <text x="464" y="166" fill={TEAL} fontSize="11" fontFamily="IBM Plex Mono, monospace">
            Softening: {sp.toFixed(1)} °C
          </text>
          <text x="58" y="140" fill={NAVY} fontSize="11" fontWeight="600">Heating Rate</text>
          <text x="58" y="158" fill="#475569" fontSize="13" fontFamily="IBM Plex Mono, monospace">{num('heatingRate', 5).toFixed(1)} °C/min</text>
        </svg>
      );
    }

    case 'exp-5': {
      const duct = result.readings[0]?.value ?? 72;
      const curLen = duct * progress;
      const stretchPx = Math.min(340, (curLen / 100) * 340);
      const isBroken = progress >= 0.96;

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Bitumen Ductility testing trough simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />

          {/* Trough frame */}
          <rect x="46" y="72" width="548" height="148" rx="6" fill="#e0f2fe" stroke={NAVY} strokeWidth="3" />
          <rect x="50" y="96" width="540" height="120" fill={WATER} opacity="0.55" />

          {/* Scale ruler bar */}
          <rect x="92" y="232" width="440" height="26" rx="2" fill="#ffffff" stroke="#94a3b8" />
          {Array.from({ length: 11 }).map((_, i) => (
            <g key={i}>
              <line x1={92 + i * 44} y1="232" x2={92 + i * 44} y2="244" stroke={NAVY} strokeWidth="1.2" />
              <text x={92 + i * 44} y="253" textAnchor="middle" fill="#475569" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                {i * 10}
              </text>
            </g>
          ))}
          <text x="546" y="250" fill="#64748b" fontSize="10">cm</text>

          {/* Fixed Left Clip */}
          <rect x="76" y="138" width="22" height="34" rx="2" fill={BRASS} stroke="#78350f" strokeWidth="1.2" />

          {/* Moving Right Carriage */}
          <g transform={`translate(${stretchPx} 0)`}>
            <rect x="114" y="138" width="22" height="34" rx="2" fill={BRASS} stroke="#78350f" strokeWidth="1.2" />
            <line x1="125" y1="172" x2="125" y2="232" stroke="#dc2626" strokeWidth="1.8" />
          </g>

          {/* Stretched Bitumen Thread */}
          {!isBroken ? (
            <path
              d={`M98 145 Q${98 + (stretchPx + 16) * 0.5} ${155 - 2} ${114 + stretchPx} 145 L${114 + stretchPx} 165 Q${98 + (stretchPx + 16) * 0.5} ${155 + 2} 98 165 Z`}
              fill={BITUMEN}
            />
          ) : (
            <g>
              <path d={`M98 148 Q${98 + stretchPx * 0.35} 155 ${98 + stretchPx * 0.44} 155 Q${98 + stretchPx * 0.35} 157 98 162 Z`} fill={BITUMEN} />
              <path d={`M${114 + stretchPx} 148 Q${114 + stretchPx * 0.65} 155 ${114 + stretchPx * 0.56} 155 Q${114 + stretchPx * 0.65} 157 ${114 + stretchPx} 162 Z`} fill={BITUMEN} />
            </g>
          )}

          {/* Readouts */}
          <text x="52" y="48" fill={NAVY} fontSize="14" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
            Elongation: <tspan fill={TEAL} fontFamily="IBM Plex Mono, monospace">{curLen.toFixed(1)} cm</tspan>
          </text>
          <text x="340" y="48" fill="#475569" fontSize="12" fontFamily="IBM Plex Mono, monospace">
            {isBroken ? 'Thread ruptured' : `Bath ${num('temperature', 27)} °C · ${num('pullRate', 5).toFixed(1)} cm/min`}
          </text>
        </svg>
      );
    }

    case 'exp-6': {
      const efflux = result.readings[0]?.value ?? 38;
      const orifice = num('orificeMm', 10);
      const collectedMl = Math.min(85, 20 + progress * 58); // starts at 20 ml oil
      const liquidHeight = (collectedMl / 100) * 90;
      const cupFill = Math.max(8, 52 - progress * 44);
      const streamWidth = orifice >= 8 ? 5 : 2.5;

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Standard Tar Viscometer efflux simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          <path d="M0 278 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Outer Water Bath Jacket */}
          <rect x="200" y="40" width="160" height="106" rx="4" fill="#e0f2fe" stroke={NAVY} strokeWidth="2.5" />
          {/* Inner Brass Bitumen Cup */}
          <rect x="244" y="54" width="72" height="84" rx="2" fill="#f1f5f9" stroke={BRASS} strokeWidth="3.5" />
          <rect x="248" y={136 - cupFill} width="64" height={cupFill} fill={BITUMEN} />

          {/* Lifted Valve Rod */}
          <line x1="280" y1="20" x2="280" y2={isRunning ? 92 : 138} stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />

          {/* Orifice Nozzle & Falling Stream */}
          <rect x={280 - streamWidth} y="146" width={streamWidth * 2} height="10" fill={BRASS} />
          {isRunning && progress < 0.96 && (
            <rect x={280 - streamWidth / 2} y="156" width={streamWidth} height={116 - liquidHeight} fill={BITUMEN} opacity="0.88" />
          )}

          {/* Graduated Cylinder */}
          <rect x="250" y="180" width="60" height="98" rx="2" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
          {/* Oil base + dark bitumen */}
          <rect x="252" y={276 - liquidHeight} width="56" height={liquidHeight} fill={BITUMEN} opacity="0.82" />
          <line x1="244" y1="255" x2="256" y2="255" stroke={TEAL} strokeWidth="1.8" />
          <text x="238" y="258" textAnchor="end" fill={TEAL} fontSize="10" fontFamily="IBM Plex Mono, monospace">25 ml</text>
          <line x1="244" y1="210" x2="256" y2="210" stroke={TEAL} strokeWidth="1.8" />
          <text x="238" y="213" textAnchor="end" fill={TEAL} fontSize="10" fontFamily="IBM Plex Mono, monospace">75 ml</text>

          {/* Stopwatch Readout Card */}
          <rect x="424" y="88" width="174" height="114" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="440" y="112" fill="#64748b" fontSize="11">Stopwatch (25 → 75 ml)</text>
          <text x="440" y="144" fill={NAVY} fontSize="26" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {(progress * efflux).toFixed(1)} s
          </text>
          <text x="440" y="170" fill={TEAL} fontSize="12" fontFamily="IBM Plex Mono, monospace">
            {(result.readings[1]?.value ?? 0).toFixed(0)} cSt approx.
          </text>
          <text x="440" y="190" fill="#475569" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            {orifice} mm orifice · {num('temperature', 40)} °C
          </text>
        </svg>
      );
    }

    case 'exp-7': {
      const gs = result.readings[0]?.value ?? 1.028;
      const density = result.readings[1]?.value ?? 1028;
      const stageLabels = ['A: Empty Bottle', 'B: Bottle + Water', 'C: + 50% Bitumen', 'D: + Water Top-up'];
      const stage = Math.min(3, Math.floor(progress * 4));
      const wtMap = [
        result.rowValues.wtEmpty ?? 30,
        result.rowValues.wtWater ?? 79.8,
        result.rowValues.wtBitumen ?? 55.7,
        result.rowValues.wtBitumenWater ?? 80.5,
      ];

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Specific Gravity Pycnometer bottle weighing simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          <path d="M0 265 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Four weighing stages illustrated across the bench */}
          {stageLabels.map((lbl, idx) => {
            const x = 96 + idx * 148;
            const active = idx === stage;
            return (
              <g key={lbl} opacity={active ? 1 : 0.45}>
                {/* Weighing pan */}
                <rect x={x - 42} y="218" width="84" height="6" rx="2" fill="#475569" />
                <rect x={x - 36} y="224" width="72" height="38" rx="4" fill={active ? '#1e293b' : '#cbd5e1'} />
                <text x={x} y="246" textAnchor="middle" fill={active ? '#2dd4bf' : '#334155'} fontSize="11.5" fontFamily="IBM Plex Mono, monospace">
                  {wtMap[idx].toFixed(2)}g
                </text>

                {/* Pycnometer Glass Bottle */}
                <path
                  d={`M${x - 16} 118 V142 L${x - 28} 166 V214 Q${x - 28} 218 ${x - 24} 218 H${x + 24} Q${x + 28} 218 ${x + 28} 214 V166 L${x + 16} 142 V118 Z`}
                  fill="#ffffff"
                  stroke={active ? NAVY : SLATE_LINE}
                  strokeWidth={active ? 2.5 : 1.8}
                />
                {/* Fill contents by stage */}
                {idx === 1 && (
                  <path d={`M${x - 26} 167 V215 H${x + 26} V167 L${x + 14} 142 H${x - 14} Z`} fill={WATER} opacity="0.85" />
                )}
                {(idx === 2 || idx === 3) && (
                  <rect x={x - 26} y="182" width="52" height="34" fill={BITUMEN} />
                )}
                {idx === 3 && (
                  <path d={`M${x - 26} 182 V167 L${x - 14} 142 H${x + 14} L${x + 26} 167 V182 Z`} fill={WATER} opacity="0.85" />
                )}
                {/* Capillary Stopper */}
                <rect x={x - 11} y="106" width="22" height="14" rx="2" fill="#e2e8f0" stroke="#64748b" />
                <text x={x} y="92" textAnchor="middle" fill={NAVY} fontSize="11" fontWeight={active ? '600' : '400'}>
                  {lbl}
                </text>
              </g>
            );
          })}

          {/* Summary Bar */}
          <rect x="170" y="24" width="300" height="36" rx="5" fill="#ffffff" stroke="#cbd5e1" />
          <text x="320" y="47" textAnchor="middle" fill={NAVY} fontSize="13" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            Sp. Gr. = {gs.toFixed(3)}  ·  ρ = {density.toFixed(0)} kg/m³
          </text>
        </svg>
      );
    }

    case 'exp-8': {
      const stab = result.readings[0]?.value ?? 12.7;
      const flow = result.readings[1]?.value ?? 3.2;
      const curLoad = stab * Math.sin(Math.min(1, progress) * (Math.PI / 2));
      const curFlow = flow * progress;
      const crushPx = Math.min(14, curFlow * 2.6);
      const needleAngle = -110 + (curLoad / 20) * 220;

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Marshall Stability Testing Machine simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          <path d="M0 278 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Heavy Load Frame */}
          <rect x="180" y="26" width="200" height="16" rx="2" fill={NAVY} />
          <rect x="194" y="42" width="12" height="222" fill="#64748b" />
          <rect x="354" y="42" width="12" height="222" fill="#64748b" />
          <rect x="175" y="260" width="210" height="18" rx="3" fill="#334155" />

          {/* Proving Ring */}
          <circle cx="280" cy="96" r="40" fill="none" stroke="#475569" strokeWidth="7" />
          <circle cx="280" cy="96" r="22" fill="#ffffff" stroke={NAVY} strokeWidth="1.8" />
          <g transform={`translate(280 96) rotate(${needleAngle})`}>
            <line x1="0" y1="4" x2="0" y2="-18" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" />
            <circle cx="0" cy="0" r="2.5" fill={NAVY} />
          </g>

          {/* Upper curved breaking head moving downward */}
          <g transform={`translate(0 ${crushPx})`}>
            <rect x="272" y="136" width="16" height="24" fill="#64748b" />
            <path d="M226 160 H334 V178 Q280 162 226 178 Z" fill={NAVY} />
          </g>

          {/* Compacted HMA Cylindrical Specimen (diametral view) */}
          <ellipse cx="280" cy={204 + crushPx * 0.45} rx={48 + crushPx * 0.35} ry={38 - crushPx * 0.45} fill="#27272a" stroke="#09090b" strokeWidth="2" />
          {/* Aggregate speckles inside specimen */}
          {[[-22, -8], [0, -14], [20, -6], [-12, 6], [14, 10], [-28, 12], [28, 10], [0, 18]].map(([dx, dy], i) => (
            <circle key={i} cx={280 + dx} cy={204 + dy + crushPx * 0.45} r="3.8" fill="#78716c" />
          ))}

          {/* Lower curved breaking head */}
          <path d="M226 260 V242 Q280 258 334 242 V260 Z" fill={NAVY} />

          {/* Digital Stability & Flow Panel */}
          <rect x="418" y="64" width="188" height="176" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="436" y="92" fill="#64748b" fontSize="11">Load (Stability)</text>
          <text x="436" y="120" fill={NAVY} fontSize="24" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {curLoad.toFixed(2)} kN
          </text>
          <line x1="436" y1="136" x2="588" y2="136" stroke="#e2e8f0" />
          <text x="436" y="158" fill="#64748b" fontSize="11">Flow Deformation</text>
          <text x="436" y="184" fill={TEAL} fontSize="22" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            {curFlow.toFixed(2)} mm
          </text>
          <text x="436" y="214" fill="#475569" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            Pb={num('bitumenPct', 5).toFixed(1)}% · Vv={(result.readings[2]?.value ?? 0).toFixed(1)}%
          </text>
        </svg>
      );
    }

    case 'exp-9': {
      const stripPct = result.readings[0]?.value ?? 4.5;
      const curStrip = stripPct * progress;

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Static immersion stripping test beaker simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          <path d="M0 268 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Daylight Inspection Lamp */}
          <path d="M235 28 H325 L345 50 H215 Z" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" opacity="0.85" />
          <polygon points="215,50 345,50 400,260 160,260" fill="#fef9c3" opacity="0.22" />

          {/* Immersion Beaker */}
          <rect x="190" y="88" width="180" height="178" rx="6" fill="#e0f2fe" stroke={NAVY} strokeWidth="2.5" opacity="0.7" />
          <rect x="192" y="114" width="176" height="150" fill={WATER} opacity="0.55" />

          {/* 10 Coated Aggregate Stones with live stripping fraction */}
          {[
            [225, 240], [262, 244], [298, 240], [334, 242],
            [240, 212], [278, 214], [316, 210],
            [258, 186], [296, 186],
          ].map(([cx, cy], i) => {
            const exposedShare = Math.min(1, curStrip / 35 + (i % 3) * (curStrip / 90));
            return (
              <g key={i}>
                <circle cx={cx} cy={cy} r="16" fill={BITUMEN} stroke="#09090b" strokeWidth="1" />
                {exposedShare > 0.04 && (
                  <path
                    d={`M ${cx - 10} ${cy - 4} A 14 14 0 0 1 ${cx + Math.min(14, exposedShare * 28 - 10)} ${cy + 6} Z`}
                    fill="#d6d3d1"
                    opacity="0.92"
                  />
                )}
              </g>
            );
          })}

          {/* Metrics Card */}
          <rect x="424" y="92" width="176" height="114" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="440" y="116" fill="#64748b" fontSize="11">Exposed (Stripped)</text>
          <text x="440" y="144" fill={curStrip > 5 ? '#dc2626' : TEAL} fontSize="24" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {curStrip.toFixed(1)}%
          </text>
          <text x="440" y="170" fill={NAVY} fontSize="12" fontFamily="IBM Plex Mono, monospace">
            Retained: {(100 - curStrip).toFixed(1)}%
          </text>
          <text x="440" y="192" fill="#475569" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            {num('waterTemp', 40)} °C · {(progress * num('immersionHours', 24)).toFixed(0)}h / {num('immersionHours', 24)}h
          </text>
        </svg>
      );
    }

    case 'exp-10': {
      const rpm = num('rpm', 3600);
      const curRpm = isRunning ? Math.round(rpm * Math.min(1, progress * 1.4)) : 0;
      const pb = result.readings[0]?.value ?? 5.2;
      const eff = result.readings[3]?.value ?? 98;
      const spinAngle = progress * 1440 * (rpm / 3600);
      // Effluent liquid transitions from dark black-brown to pale amber as wash completes
      const clarity = Math.min(1, progress * (num('washCycles', 3) / 3));
      const spoutColor = clarity < 0.45 ? '#27272a' : clarity < 0.8 ? '#78350f' : '#fef08a';

      return (
        <svg viewBox="0 0 640 310" className="w-full h-full select-none" role="img" aria-label="Centrifuge Extractor bitumen content apparatus simulation">
          <rect x="0" y="0" width="640" height="310" fill="#f8fafc" />
          <path d="M0 270 H640" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Centrifuge Outer Housing */}
          <rect x="130" y="110" width="240" height="106" rx="10" fill="#e2e8f0" stroke={NAVY} strokeWidth="2.5" />
          <rect x="160" y="216" width="180" height="54" rx="4" fill="#334155" />

          {/* Spinning Inner Aluminium Bowl (cross-section) */}
          <rect x="172" y="130" width="156" height="66" rx="4" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          {/* Filter paper ring */}
          <line x1="172" y1="133" x2="328" y2="133" stroke="#fef9c3" strokeWidth="5" />
          {/* Rotor shaft + clamp nut */}
          <rect x="242" y="96" width="16" height="120" fill="#475569" />
          <rect x="226" y="100" width="48" height="10" rx="2" fill={BRASS} />

          {/* Swirling Aggregate & Solvent inside bowl */}
          <g transform={`translate(250 165)`}>
            {Array.from({ length: 12 }).map((_, i) => {
              const x = -58 + (i % 6) * 23 + (isRunning ? Math.sin(spinAngle * 0.05 + i) * 4 : 0);
              const y = i < 6 ? -8 : 10;
              return <circle key={i} cx={x} cy={y} r="6.5" fill={clarity > 0.65 ? '#a8a29e' : '#3f3f46'} stroke="#1c1917" strokeWidth="0.8" />;
            })}
          </g>

          {/* Drain Spout + Effluent Receiver */}
          <path d="M370 176 H416 V206" fill="none" stroke="#475569" strokeWidth="8" />
          {isRunning && (
            <line x1="416" y1="206" x2="416" y2="254" stroke={spoutColor} strokeWidth="5" />
          )}
          <rect x="386" y="218" width="60" height="52" rx="3" fill="#ffffff" stroke="#64748b" strokeWidth="1.8" />
          <rect x="388" y={268 - Math.max(4, progress * 38)} width="56" height={Math.max(4, progress * 38)} fill={spoutColor} opacity="0.85" />

          {/* Digital Readout */}
          <rect x="466" y="88" width="150" height="114" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="480" y="112" fill="#64748b" fontSize="11">Rotor Speed</text>
          <text x="480" y="136" fill={NAVY} fontSize="20" fontWeight="700" fontFamily="IBM Plex Mono, monospace">{curRpm} RPM</text>
          <text x="480" y="160" fill={TEAL} fontSize="12" fontFamily="IBM Plex Mono, monospace">Pb = {pb.toFixed(2)}%</text>
          <text x="480" y="182" fill="#475569" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">Recovery: {eff.toFixed(1)}%</text>
        </svg>
      );
    }

    default:
      return null;
  }
}
