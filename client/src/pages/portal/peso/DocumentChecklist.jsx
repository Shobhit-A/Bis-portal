import { DOCS as APP_DOCS, PROFILE, PREVIOUS, isRenewal, CategorySelect } from './ApplicationDetails';
import { SETS, OPTIONAL as CERT_OPTIONAL, allowedSets, isAssembled } from './Certificates';
import { DOCS as AGENT_DOCS, isImported } from './IndianAgent';
import { TECH_DOCS, PRODUCT_DOCS, RECOMMENDED, RECEIPT } from './TechnicalFee';
import * as gas from './gas/gas';
import * as imp from './gasimport/gasImport';
import * as smpv from './smpv/smpv';

const BADGE = {
  Uploaded: 'bg-green-100 text-green-700',
  Done: 'bg-green-100 text-green-700',
  Missing: 'bg-red-100 text-red-700',
  'Not uploaded': 'bg-gray-100 text-gray-500',
  'Not applicable': 'bg-gray-100 text-gray-400',
  'Choose a set': 'bg-yellow-100 text-yellow-700',
};

DocumentChecklist.isComplete = (formData) => (formData.application?.category ? [] : ['PESO Category']);

// Read-only once a category is chosen: status is derived from the uploads/answers on the other tabs, so it can never go stale
export default function DocumentChecklist({ formData, updateSection, isSubmitted, getDocForField }) {
  if (!formData.application?.category) {
    return (
      <div className="card">
        <div className="section-header">Choose your PESO category first</div>
        <div className="p-6 space-y-4">
          <CategorySelect formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} />
          <p className="text-xs text-gray-500">The document checklist and the next tabs depend on this choice. You can change it later on the Application & Product tab.</p>
        </div>
      </div>
    );
  }

  const has = key => !!getDocForField(key);
  const req = ([key, label]) => ({ label, status: has(key) ? 'Uploaded' : 'Missing', required: true });
  const opt = ([key, label]) => ({ label, status: has(key) ? 'Uploaded' : 'Not uploaded', required: false });
  const cert = formData.certificates || {};
  const set = allowedSets(formData).includes(cert.set) ? SETS[cert.set] : null;
  const imported = isImported(formData);

  const isGas = gas.isGas(formData);
  const gasGroups = () => {
    const previous = formData.application?.gasType && !gas.isNewUnit(formData) ? [req(gas.PREVIOUS)] : [];
    const reval = ['Revalidation', gas.REVAL_DOCS.map(req)];
    if (!gas.needsFullDetails(formData)) return [['Application', previous], reval, ['Fee', [opt(gas.RECEIPT)]]];
    return [
      ['Application', [...gas.APP_DOCS.map(req), ...previous]],
      ['Manufacturing', [...gas.MFG_DOCS.map(req), gas.isoNeeded(formData) ? req(gas.ISO) : opt(gas.ISO), opt(gas.MFG_EXTRA)]],
      ['Design', [...gas.DESIGN_DOCS.map(req), opt(gas.DESIGN_CERT), ...(gas.isCylinderUnit(formData) ? gas.CYLINDER_LOGOS.map(opt) : [])]],
      ['Site and company documents', gas.siteDocs(formData).map(req)],
      ...(gas.isReval(formData) ? [reval] : []),
      ...(gas.isForeign(formData) ? [['Foreign manufacturer', gas.FOREIGN_DOCS.map(req)]] : []),
      ['Fee', [opt(gas.RECEIPT)]],
    ];
  };

  const isImport = imp.isImport(formData);
  const importGroups = () => [
    ['Application', [...imp.APP_DOCS.map(req), ...(imp.isAmendment(formData) ? [req(imp.EXISTING)] : [])]],
    ['Goods to import', [...imp.goodsDocs(formData).map(req), ...imp.GOODS_OPTIONAL.map(opt)]],
    ['Storage and safety', [...(imp.needsStorageLicence(formData) ? [req(imp.STORAGE_LICENCE)] : []), ...imp.SAFETY_DOCS.map(imp.isCylinder(formData) ? req : opt)]],
    ['Fee', [opt(imp.RECEIPT)]],
  ];

  const isSmpv = smpv.isSmpv(formData);
  const smpvType = formData.application?.smpvType;
  const smpvGroups = () => [
    ['Application', [...smpv.APP_DOCS.map(req), ...(smpvType === 'grant' ? [req(smpv.PRIOR_APPROVAL)] : []),
      ...(smpv.hasLicence(formData) ? [req(smpv.LICENCE)] : []), ...(smpvType === 'transfer' ? [req(smpv.CONSENT)] : [])]],
    ['Documents and drawings', smpvType ? [...smpv.requiredDocs(formData).map(req), opt(smpv.OTHER)] : [{ label: 'Depends on the application type', status: 'Not applicable', required: false }]],
    ['Fee', [opt(smpv.RECEIPT)]],
  ];

  const groups = isGas ? gasGroups() : isImport ? importGroups() : isSmpv ? smpvGroups() : [
    ['Application', [...APP_DOCS.map(req), req(PROFILE),
      isRenewal(formData) ? req(PREVIOUS) : { label: PREVIOUS[1] + ' (change in design or standard only)', status: 'Not applicable', required: false }]],
    [`Certificates${set ? ` — ${set.label}` : ' (any one set)'}`, [
      ...(set ? set.docs.map(req) : [{ label: 'IECEx / EU / Indian-lab certificate set', status: 'Choose a set', required: true }]),
      { label: 'Certificate covers the complete equipment and all electrical components', status: cert.coversWholeCamera ? 'Done' : 'Missing', required: true },
      opt(CERT_OPTIONAL[0]),
      isAssembled(formData) ? req(CERT_OPTIONAL[1]) : opt(CERT_OPTIONAL[1]),
    ]],
    ['Indian agent or service provider (imported equipment)', AGENT_DOCS.map(d => imported ? req(d) : { label: d[1], status: 'Not applicable', required: false })],
    ['Technical and fee', [...TECH_DOCS.map(req), opt(RECEIPT)]],
    ['Product documents', PRODUCT_DOCS.map(req)],
    ['Supporting documents (optional)', RECOMMENDED.map(opt)],
  ];
  const required = groups.flatMap(([, rows]) => rows).filter(r => r.required);
  const done = required.filter(r => r.status === 'Uploaded' || r.status === 'Done').length;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Document Checklist — PESO {gas.isCylinderUnit(formData) ? 'Manufacture of Gas Cylinders' : isGas ? 'Gas Cylinder Valves & Regulators' : isImport ? 'Gas Cylinder Import Licence' : isSmpv ? `Licence to Store Gas in Pressure Vessels${smpv.licenceForm(formData) ? ` (${smpv.licenceForm(formData)})` : ''}` : 'Ex Electrical Equipment'}</div>
        <div className="p-6 space-y-5">
          <div className="text-sm font-medium text-gray-700">{done} of {required.length} required items complete</div>
          {groups.map(([title, rows]) => (
            <div key={title}>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{title}</div>
              <table className="w-full text-xs border border-border rounded">
                <tbody>
                  {rows.map(r => (
                    <tr key={r.label} className="border-t border-border first:border-0">
                      <td className="px-3 py-2">{r.label}{r.required && <span className="text-red-500"> *</span>}</td>
                      <td className="px-3 py-2 w-36 text-right">
                        <span className={`px-2 py-0.5 rounded font-medium ${BADGE[r.status]}`}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          <p className="text-xs text-gray-400">Statuses update automatically as you upload documents on the following tabs.</p>
        </div>
      </div>
    </div>
  );
}
