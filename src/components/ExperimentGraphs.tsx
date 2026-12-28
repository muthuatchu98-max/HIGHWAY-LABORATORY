import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExperimentDefinition, ObservationRow } from '../types/lab';
import { computeRowDerived } from '../utils/calculations';

interface Props {
  experiment: ExperimentDefinition;
  rows: ObservationRow[];
}

export function ExperimentGraphs({ experiment, rows }: Props) {
  if (!rows.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <h3 className="text-base font-semibold text-navy-900">No Data Available to Plot</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Graphs are plotted strictly from your recorded observation table readings. Record trials in the simulation or load reference data in the Observation tab.
        </p>
      </div>
    );
  }

  const hasSample = rows.some((r) => r.isSample);
  const chartData: Record<string, string | number>[] = rows.map((row) => {
    const calc = computeRowDerived(experiment.id, row.values);
    return {
      trialLabel: `T${row.trial}`,
      ...row.values,
      ...calc,
    };
  });

  const sortedByTemp = [...chartData].sort((a, b) => Number(a.tempC ?? 0) - Number(b.tempC ?? 0));
  const sortedByPb = [...chartData].sort(
    (a, b) => Number(a.bitumenPct ?? 0) - Number(b.bitumenPct ?? 0)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-navy-900">
            Scientific Plots from Recorded Observations
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Generated dynamically from {rows.length} recorded {rows.length === 1 ? 'trial' : 'trials'}.
            {hasSample && (
              <span className="text-amber-700 font-medium">
                {' '}· Contains simulated reference data points.
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Special multi-curve suite for Marshall Mix Design */}
      {experiment.id === 'exp-8' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard title="Marshall Stability vs. Bitumen Content" subtitle="MoRTH BC minimum: 9.0 kN">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={sortedByPb} margin={{ top: 10, right: 16, left: 4, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bitumenPct" label={{ value: 'Bitumen Content (%)', position: 'insideBottom', offset: -12, fontSize: 11 }} tick={{ fontSize: 11 }} />
                <YAxis label={{ value: 'Stability (kN)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <ReferenceLine y={9.0} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'Min 9 kN', fontSize: 10, fill: '#dc2626' }} />
                <Line type="monotone" dataKey="correctedStability" name="Stability (kN)" stroke="#0f2942" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Flow Value vs. Bitumen Content" subtitle="MoRTH BC target band: 2.0 – 4.0 mm">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={sortedByPb} margin={{ top: 10, right: 16, left: 4, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bitumenPct" label={{ value: 'Bitumen Content (%)', position: 'insideBottom', offset: -12, fontSize: 11 }} tick={{ fontSize: 11 }} />
                <YAxis label={{ value: 'Flow (mm)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <ReferenceLine y={4.0} stroke="#dc2626" strokeDasharray="4 4" />
                <ReferenceLine y={2.0} stroke="#0d9488" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="flowMm" name="Flow (mm)" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Bulk Specific Gravity (Gmb) vs. Bitumen Content" subtitle="Peak locates optimum compaction density">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={sortedByPb} margin={{ top: 10, right: 16, left: 4, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bitumenPct" label={{ value: 'Bitumen Content (%)', position: 'insideBottom', offset: -12, fontSize: 11 }} tick={{ fontSize: 11 }} />
                <YAxis domain={['auto', 'auto']} label={{ value: 'Gmb (g/cm³)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="gmb" name="Gmb (g/cm³)" stroke="#1f4e78" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Air Voids (Vv) & VFB vs. Bitumen Content" subtitle="Design air voids target: 4.0% (3–5% band)">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={sortedByPb} margin={{ top: 10, right: 16, left: 4, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="bitumenPct" label={{ value: 'Bitumen Content (%)', position: 'insideBottom', offset: -12, fontSize: 11 }} tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" label={{ value: 'Vv (%)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" label={{ value: 'VFB (%)', angle: 90, position: 'insideRight', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine yAxisId="left" y={4.0} stroke="#dc2626" strokeDasharray="4 4" />
                <Line yAxisId="left" type="monotone" dataKey="vv" name="Air Voids Vv (%)" stroke="#dc2626" strokeWidth={2.2} dot={{ r: 4 }} />
                <Line yAxisId="right" type="monotone" dataKey="vfb" name="VFB (%)" stroke="#0d9488" strokeWidth={2.2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      ) : experiment.id === 'exp-1' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard title="LA Abrasion Value vs. MoRTH Limit" subtitle="Wearing course limit: ≤ 30%">
            <ResponsiveContainer width="100%" height={270}>
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="trialLabel" tick={{ fontSize: 11 }} />
                <YAxis label={{ value: 'LA (%)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine y={30} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'Limit 30%', fontSize: 10, fill: '#dc2626' }} />
                <Bar dataKey="abrasionValue" name="LA Abrasion (%)" fill="#0f2942" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Aggregate Impact Value (AIV)" subtitle="Wearing course limit: ≤ 24%">
            <ResponsiveContainer width="100%" height={270}>
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="trialLabel" tick={{ fontSize: 11 }} />
                <YAxis label={{ value: 'AIV (%)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine y={24} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'Limit 24%', fontSize: 10, fill: '#dc2626' }} />
                <Bar dataKey="impactValue" name="Impact Value (%)" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      ) : experiment.id === 'exp-6' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <ChartCard title="Efflux Time vs. Temperature" subtitle="Viscosity drops exponentially as temperature rises">
            <ResponsiveContainer width="100%" height={270}>
              <LineChart data={sortedByTemp} margin={{ top: 10, right: 16, left: 4, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="tempC" label={{ value: 'Temperature (°C)', position: 'insideBottom', offset: -12, fontSize: 11 }} tick={{ fontSize: 11 }} />
                <YAxis label={{ value: 'Efflux Time (s)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="effluxTime" name="Efflux Time (s)" stroke="#0f2942" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Estimated Kinematic Viscosity" subtitle="Converted from efflux timing">
            <ResponsiveContainer width="100%" height={270}>
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="trialLabel" tick={{ fontSize: 11 }} />
                <YAxis label={{ value: 'Viscosity (cSt)', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="kinematicViscosity" name="Kinematic Visc. (cSt)" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      ) : (
        <ChartCard
          title={`${experiment.primaryMetricLabel} Across Recorded Trials`}
          subtitle={experiment.performanceSpecLabel}
        >
          <ResponsiveContainer width="100%" height={290}>
            <BarChart data={chartData} margin={{ top: 12, right: 20, left: 8, bottom: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="trialLabel" tick={{ fontSize: 11 }} />
              <YAxis
                label={{
                  value: `${experiment.primaryMetricLabel}${experiment.primaryMetricUnit ? ` (${experiment.primaryMetricUnit})` : ''}`,
                  angle: -90,
                  position: 'insideLeft',
                  fontSize: 11,
                }}
                tick={{ fontSize: 11 }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {experiment.id === 'exp-2' && (
                <>
                  <Bar dataKey="specificGravity" name="Bulk Sp. Gr." fill="#0f2942" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="waterAbsorption" name="Water Absorption (%)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </>
              )}
              {experiment.id === 'exp-3' && (
                <Bar dataKey="penetrationValue" name="Penetration (0.1 mm)" fill="#0f2942" radius={[4, 4, 0, 0]} />
              )}
              {experiment.id === 'exp-4' && (
                <>
                  <Bar dataKey="ball1Temp" name="Ball 1 (°C)" fill="#0f2942" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ball2Temp" name="Ball 2 (°C)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </>
              )}
              {experiment.id === 'exp-5' && (
                <>
                  <ReferenceLine y={50} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'Min 50 cm', fontSize: 10, fill: '#dc2626' }} />
                  <Bar dataKey="ductilityValue" name="Ductility (cm)" fill="#0f2942" radius={[4, 4, 0, 0]} />
                </>
              )}
              {experiment.id === 'exp-7' && (
                <Bar dataKey="specificGravity" name="Specific Gravity" fill="#0f2942" radius={[4, 4, 0, 0]} />
              )}
              {experiment.id === 'exp-9' && (
                <>
                  <ReferenceLine y={5} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'Max 5%', fontSize: 10, fill: '#dc2626' }} />
                  <Bar dataKey="strippedPct" name="Stripped Area (%)" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="retainedCoatingPct" name="Retained Coating (%)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </>
              )}
              {experiment.id === 'exp-10' && (
                <Bar dataKey="bitumenPct" name="Extracted Bitumen (%)" fill="#0f2942" radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 print-break-inside-avoid">
      <div className="mb-3">
        <h4 className="text-sm font-semibold text-navy-900">{title}</h4>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
