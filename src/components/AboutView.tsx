export function AboutView() {
  return (
    <div className="space-y-6 animate-lab-fade max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">About the Highway Engineering Virtual Lab</h1>
        <p className="text-sm text-slate-600 mt-1">
          Department of Civil Engineering · Interactive Undergraduate Laboratory Platform
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
        <h2 className="text-base font-semibold text-navy-900">Academic Purpose</h2>
        <p>
          This browser-based Virtual Laboratory supports undergraduate and diploma civil engineering students studying pavement materials testing and flexible highway mix design. It covers all ten prescribed experiments spanning three core groups: Tests on Aggregates, Tests on Bitumen, and Tests on Bituminous Mixes.
        </p>
        <p>
          Every module follows a consistent 12-step academic workflow—from background theory and interactive apparatus inspection to live simulation controls, editable observation records, automated engineering calculations, dynamic Recharts plotting, editable student conclusions, viva voce preparation, and print-ready PDF lab reports.
        </p>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4 text-sm text-slate-700 leading-relaxed">
        <h2 className="text-base font-semibold text-navy-900">Simulation Methodology &amp; Scientific Limitations</h2>
        <p>
          All interactive apparatus simulations run locally in the browser using simplified, scientifically grounded empirical and analytical mathematical models calibrated to Indian Standards (IS 2386, IS 1202, IS 1203, IS 1205, IS 1206, IS 1208, IS 6241), ASTM/AASHTO specifications, and MoRTH highway acceptance limits.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            This platform does <strong>not</strong> perform computationally intensive finite element analysis (FEA), discrete element fracture modeling (DEM), or 3D computational fluid dynamics (CFD).
          </li>
          <li>
            Calculated observation-table equations (such as LA Abrasion %, Specific Gravity, Water Absorption, Penetration, Softening Point, Marshall Vv/VMA/VFB/Gmb, and Centrifuge Binder %) apply the exact textbook engineering formulas directly to student-entered readings.
          </li>
          <li>
            Virtual experiments are intended for pre-lab preparation, conceptual mastery, and post-lab verification—they supplement, rather than replace, hands-on physical laboratory qualification of real road materials.
          </li>
        </ul>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3 text-sm text-slate-700 leading-relaxed">
        <h2 className="text-base font-semibold text-navy-900">Data Storage &amp; Privacy</h2>
        <p>
          All observation records, student report details, procedure checklists, conclusions, viva reveal states, and experiment history are stored strictly inside your local browser storage (<code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">localStorage</code>). CSV exports and PDF reports are generated client-side using standard browser APIs and the browser print dialog.
        </p>
      </section>
    </div>
  );
}
