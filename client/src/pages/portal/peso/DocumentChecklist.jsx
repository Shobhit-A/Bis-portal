import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Field, MultiFileUpload } from '../../../components/FormField';
import { CategorySelect } from './ApplicationDetails';
import { PROTECTIONS, ZONES } from './EquipmentDetails';
import { SETS, allowedSets } from './Certificates';
import { isImported } from './IndianAgent';
import * as gas from './gas/gas';
import * as imp from './gasimport/gasImport';
import * as smpv from './smpv/smpv';

// Remarks are saved under the wording; old wording still finds a remark saved before a rename
const RENAMED = {
  'OEM authorisation letter addressed to the Chief Controller of Explosives, Nagpur, authorising the Indian entity to apply on its behalf': 'OEM authorization letter addressed to the Chief Controller of Explosives, Nagpur, authorizing the Indian entity to apply on its behalf',
  'Company profile, correspondence address, GST/PAN where applicable and authorised signatory details': 'Company profile, correspondence address, GST/PAN where applicable and authorized signatory details',
  'EU Declaration of Conformity (DoC), signed by a manufacturer official resident in an EU country': 'EU Declaration of Conformity (DoC), signed by manufacturer official resident in an EU country',
  'Product description, intended use, list of models and variants, and which certificate covers each model': 'Product description, intended use, list of models and variants with certificate mapping',
  'Application form, signed by authorised signatory with name and designation': 'Application form, signed by authorized signatory with name and designation',
  'Previous PESO approval, if this is a change to an approved design or standard': 'Previous PESO approval and change details, for amendment / revalidation cases',
  'Scrutiny fee at INR 2,000 per certificate, paid when the application is filed on the PESO portal (enter the number of certificates)': 'Scrutiny fee at INR 2,000 per certificate and payment evidence through prescribed portal method',
};

// Tab names used in the checklist's "→ … tab" hints, and their paths (as in pesoTabs.js)
const TAB_PATHS = { 'Application Form': 'application', 'Technical Documents & Fee': 'technical-fee', 'Indian Agent / Service Provider': 'indian-agent', 'Test Certificates': 'certificates', 'PESO Account Creation': 'registration', 'Equipment Details': 'equipment' };

// Same codes as Absolute Veritas's PESO documents checklist
const CODES = [
  ['M', 'Mandatory — listed in the current PESO SOP'],
  ['C', 'Conditional — depends on your product, certification route or application type'],
  ['S', 'Supporting — recommended by Absolute Veritas'],
];
const REMARKS = ['Yes', 'No', 'Not applicable'];

DocumentChecklist.isComplete = (formData) => (formData.application?.category ? [] : ['PESO Category']);

// Rows come from the category and answers on the other tabs. The client marks each one in Remark (saved under formData.checklist, keyed by document).
export default function DocumentChecklist({ formData, updateSection, isSubmitted, getDocForField, docsFor, onDocUploaded, onDocRemoved }) {
  const here = useLocation().pathname.replace(/\/$/, '');
  // The rows shown here are saved as formData.checklistRows ([group, [[label, code], …]]) so the admin Excel can list them
  const shown = useRef(null);
  shown.current = null;
  useEffect(() => {
    if (!isSubmitted && shown.current && JSON.stringify(shown.current) !== JSON.stringify(formData.checklistRows)) updateSection('checklistRows', shown.current);
  });
  if (!formData.application?.category) {
    return (
      <div className="card">
        <div className="section-header">Choose your PESO category first</div>
        <div className="p-6 space-y-4">
          <CategorySelect formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} />
          <p className="text-xs text-gray-500">The document checklist and the next tabs depend on this choice. You can change it later on the Application Form tab.</p>
        </div>
      </div>
    );
  }

  const has = key => !!getDocForField(key);
  const req = ([key, label]) => ({ label, code: 'M', uploaded: has(key) });
  const opt = ([key, label]) => ({ label, code: 'S', uploaded: has(key) });
  const cond = ([key, label]) => ({ label, code: 'C', uploaded: has(key) });

  const isGas = gas.isGas(formData);
  const gasGroups = () => {
    const previous = formData.application?.gasType && !gas.isNewUnit(formData) ? [cond(gas.PREVIOUS, true)] : [];
    const reval = ['Revalidation', gas.REVAL_DOCS.map(req)];
    if (!gas.needsFullDetails(formData)) return [['Application', previous], reval, ['Fee', [opt(gas.RECEIPT)]]];
    return [
      ['Application', [...gas.APP_DOCS.map(req), ...previous]],
      ['Manufacturing', [...gas.MFG_DOCS.map(req), cond(gas.ISO, gas.isoNeeded(formData)), opt(gas.MFG_EXTRA)]],
      ['Design', [...gas.DESIGN_DOCS.map(req), opt(gas.DESIGN_CERT), ...(gas.isCylinderUnit(formData) ? gas.CYLINDER_LOGOS.map(opt) : [])]],
      ['Site and company documents', gas.siteDocs(formData).map(req)],
      ...(gas.isReval(formData) ? [reval] : []),
      ...(gas.isForeign(formData) ? [['Foreign manufacturer', gas.FOREIGN_DOCS.map(req)]] : []),
      ['Fee', [opt(gas.RECEIPT)]],
    ];
  };

  const isImport = imp.isImport(formData);
  const importGroups = () => [
    ['Application', [...imp.APP_DOCS.map(req), ...(imp.isAmendment(formData) ? [cond(imp.EXISTING, true)] : [])]],
    ['Goods to import', [...imp.goodsDocs(formData).map(req), ...imp.GOODS_OPTIONAL.map(opt)]],
    ['Storage and safety', [...(imp.needsStorageLicence(formData) ? [cond(imp.STORAGE_LICENCE, true)] : []), ...imp.SAFETY_DOCS.map(d => cond(d, imp.isCylinder(formData)))]],
    ['Fee', [opt(imp.RECEIPT)]],
  ];

  const isSmpv = smpv.isSmpv(formData);
  const smpvType = formData.application?.smpvType;
  const smpvGroups = () => [
    ['Application', [...smpv.APP_DOCS.map(req), ...(smpvType === 'grant' ? [cond(smpv.PRIOR_APPROVAL, true)] : []),
      ...(smpv.hasLicence(formData) ? [cond(smpv.LICENCE, true)] : []), ...(smpvType === 'transfer' ? [cond(smpv.CONSENT, true)] : [])]],
    ['Documents and drawings', smpvType ? [...smpv.requiredDocs(formData).map(req), opt(smpv.OTHER)] : [{ label: 'Depends on the application type (choose it on the Application Form tab)', code: 'C' }]],
    ['Fee', [opt(smpv.RECEIPT)]],
  ];

  // Ex electrical: Absolute Veritas "PESO Approval – Documents Checklist" word for word (PESO SOP for Ex-Electrical Apparatus, July 2025).
  // Each item is ticked from the upload or answers that cover it on the other tabs.
  const exGroups = () => {
    const a = formData.application || {};
    const e = formData.equipment || {};
    const filled = (...vals) => vals.every(Boolean);
    const models = (e.items || []).some(r => r.model);
    const certSet = formData.certificates?.set;
    const imported = isImported(formData);
    const TAB = { application: 'Application Form', technical: 'Technical Documents & Fee', agent: 'Indian Agent / Service Provider', certificates: 'Test Certificates', registration: 'PESO Account Creation', equipment: 'Equipment Details' };
    // up() remembers the tab of the upload it checks, so the next row can say where to upload
    let lastTab;
    const up = (...keys) => { lastTab = TAB[keys[0].split('_')[0]]; return keys.every(has); };
    const row = (label, code, done, doneText, tab = lastTab) => { const r = { label, code, uploaded: !!done, doneText, tab }; lastTab = undefined; return r; };
    const field = (label, code, done, tab) => row(label, code, done, '✓ filled in', tab);
    return [
      // Made in India: no Indian agent, so no OEM letter, service agreement or agent documents (PESO SOP, section A vs B)
      [imported ? 'Foreign manufacturer' : 'Manufacturer', [
        field('Manufacturer name, registered address and complete factory address', 'M', filled(a.manufacturerName, a.manufacturerAddress, a.factoryAddress), 'Application Form'),
        row('Company profile and business registration / incorporation evidence', 'M', up('application_company_profile')),
        row('Manufacturing technical personnel list with functions and qualifications', 'M', up('technical_manpower')),
        row('Manufacturing equipment / machinery list', 'M', up('technical_equipment_list')),
        row('Quality control and testing instrument list', 'M', up('technical_qc_instruments')),
        row('ISO 9001 or applicable quality-system certificate; customer references, if available', 'S', up('technical_iso9001')),
        ...(imported ? [
          row('OEM authorisation letter addressed to the Chief Controller of Explosives, Nagpur, authorising the Indian entity to apply on its behalf', 'M', up('agent_authorisation_letter')),
          row('Executed service agreement with Indian distributor/service provider, covering commissioning, repairs, spares and after-sales support', 'M', up('agent_service_agreement')),
        ] : []),
      ]],
      ...(imported ? [['Indian distributor / service provider', [
        row('Certificate of Incorporation (company), registered partnership / LLP evidence, or GST certificate with PAN (proprietorship)', 'M', up('agent_incorporation')),
        row('Company profile, correspondence address, GST/PAN where applicable and authorised signatory details', 'M', up('agent_company_profile')),
        row('Technical service team list, qualifications, OEM training evidence and service infrastructure', 'M', up('agent_service_team')),
      ]]] : []),
      // The Word checklist lists only the ATEX route; the route picked here (same answer as on Test Certificates) decides the rows
      ['Test certificates', SETS[certSet] ? [
        ...(certSet === 'B' ? [
          row('EU Type Examination Certificate, including current schedules and supplements', 'M', up('certificates_eu_type_exam')),
          row('ATEX test report covering the apparatus', 'M', up('certificates_eu_test_report')),
          row('Certified drawings corresponding to the certificate and test report', 'M', up('certificates_eu_drawing')),
          row('Valid Production Quality Assurance / Assessment Notification (QAN)', 'M', up('certificates_eu_pqan')),
          row('EU Declaration of Conformity (DoC), signed by a manufacturer official resident in an EU country', 'M', up('certificates_eu_doc')),
        ] : SETS[certSet].docs.map(([key, label]) => row(label, 'M', up(key)))),
        row('Relevant component certificates and supporting test evidence, where applicable', 'C', up('certificates_components')),
      ] : [{ label: 'Choose your certificate route above to see its documents', code: 'M' }],
      !isSubmitted && (
        <div className="flex items-center gap-2 mb-2 text-sm">
          <span className="text-gray-700">Which certificate route? *</span>
          <select className="input w-auto py-1 text-sm" value={allowedSets(formData).includes(certSet) ? certSet : ''}
            onChange={ev => updateSection('certificates', { ...formData.certificates, set: ev.target.value })}>
            <option value="">Select</option>
            {allowedSets(formData).map(k => <option key={k} value={k}>{SETS[k].label.replace(/^Set . — /, '')}</option>)}
          </select>
        </div>
      )],
      ['Product information and technical review', [
        field('Product description, intended use, list of models and variants, and which certificate covers each model', 'M', filled(a.productDescription, models), 'Application Form and Equipment Details'),
        row('Datasheet / catalogue, electrical ratings and operating principle', 'M', up('technical_datasheet')),
        field('Complete Ex marking, protection concept, gas group, zone, EPL and temperature class', 'M',
          filled(e.exMarking, e.gasGroup, e.epl, e.tempClass, PROTECTIONS.some(x => e.protections?.[x]), ZONES.some(z => e.zones?.[z])), 'Equipment Details'),
        field('Ambient temperature range, IP rating, special conditions of use (X) and restrictions, as applicable', 'M', filled(e.ambientRange, e.ipRating), 'Equipment Details'),
        row('Product photographs, nameplate / marking artwork and installation, operating and maintenance instructions', 'M', up('technical_photos', 'technical_manual')),
        field('List of applicable IEC / EN standards and editions, referenced drawings and revision numbers', 'M', filled(e.standards), 'Equipment Details'),
        row('For an assembly: component schedule plus assembly-level conformity evidence covering installed components; check special assembly requirements under SOP Section C', 'C', up('certificates_assembly')),
      ]],
      ['PESO application and submission', [
        row('Application form, signed by authorised signatory with name and designation', 'M', up('application_signed_form')),
        row('Covering letter, application reference / inward number and document index', 'S', up('application_covering_letter')),
        field('Scrutiny fee at INR 2,000 per certificate, paid when the application is filed on the PESO portal (enter the number of certificates)', 'M', filled(formData.technical?.certificateCount), 'Technical Documents & Fee'),
        row('Non-installation declaration or other portal-specific declarations, if requested', 'C', up('technical_declarations')),
        row('Purchase order / enquiry or intended end-use evidence, if requested', 'S', up('technical_end_use')),
        row('Previous PESO approval, if this is a change to an approved design or standard', 'C', has('application_previous_approval') || has('registration_previous_certificate'), undefined, 'PESO Account Creation or Application Form'),
      ]],
    ];
  };
  const isEx = !isGas && !isImport && !isSmpv;
  const groups = isGas ? gasGroups() : isImport ? importGroups() : isSmpv ? smpvGroups() : exGroups();
  const allRows = groups.flatMap(([, rows]) => rows);
  shown.current = groups.map(([title, rows]) => [title, rows.map(r => [r.label, r.code])]);
  const remarks = { ...formData.checklist };
  for (const [now, was] of Object.entries(RENAMED)) if (!remarks[now] && remarks[was]) remarks[now] = remarks[was];
  const marked = allRows.filter(r => remarks[r.label]).length;
  const setRemark = (label, value) => {
    updateSection('checklist', { ...remarks, [label]: value });
    // A previous PESO approval means the client already has a PESO account (see hasPreviousApproval in Registration.jsx)
    if (value === 'Yes' && /previous PESO approval/i.test(label)) updateSection('registration', { ...formData.registration, hasPesoId: 'yes' });
  };
  const letter = (i) => String.fromCharCode(65 + i);

  return (
    <div className="space-y-6">
      {/* Clearing the category brings back the chooser; answers and uploads stay in the form, so picking it again restores them */}
      {!isSubmitted && (
        <button type="button" onClick={() => updateSection('application', { ...formData.application, category: '' })} className="btn-secondary text-sm">
          ← Change category
        </button>
      )}
      <div className="card">
        <div className="section-header">
          Document Checklist — PESO {gas.isCylinderUnit(formData) ? 'Manufacture of Gas Cylinders' : isGas ? 'Gas Cylinder Valves & Regulators' : isImport ? 'Gas Cylinder Import Licence' : isSmpv ? `Licence to Store Gas in Pressure Vessels${smpv.licenceForm(formData) ? ` (${smpv.licenceForm(formData)})` : ''}` : 'Ex Electrical Equipment'}
        </div>
        <div className="p-6 space-y-5">
          {isEx && (
            <div className="text-xs text-gray-600 space-y-1">
              <div>Reference: PESO SOP for Ex-Electrical Apparatus (July 2025), Section {formData.application?.origin === 'indian' ? 'A' : 'B'} and C. For equipment within the scope of Rule 106 of the Petroleum Rules, 2002.</div>
              <div className="grid sm:grid-cols-3 gap-2 pt-1">
                <div><span className="text-gray-500">Manufacturer:</span> {formData.application?.manufacturerName || '—'}</div>
                <div><span className="text-gray-500">Country:</span> {formData.application?.manufacturerCountry || '—'}</div>
                <div><span className="text-gray-500">Product / series:</span> {formData.application?.cameraSeries || '—'}</div>
              </div>
              {/* The checklist is the first tab, so ask the origin here too; it is the same answer as on the Application Form */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-sm text-gray-700">
                <span className="font-medium">Where is the equipment made? *</span>
                {[['imported', 'Outside India (imported)'], ['indian', 'Made in India']].map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" checked={formData.application?.origin === v} disabled={isSubmitted}
                      onChange={() => updateSection('application', { ...formData.application, origin: v })} /> {l}
                  </label>
                ))}
                {!formData.application?.origin && <span className="text-xs text-yellow-700">Choose one to see the right documents.</span>}
              </div>
            </div>
          )}
          <div className="text-sm font-medium text-gray-700">{marked} of {allRows.length} items marked</div>
          <div className="text-xs text-gray-600 bg-gray-50 border border-border rounded p-3 space-y-0.5">
            {CODES.map(([c, meaning]) => <div key={c}><span className="font-semibold">{c}</span> = {meaning}</div>)}
            <div className="pt-1 text-gray-500">Remark: mark each document Yes (ready), No (not ready yet) or Not applicable.</div>
          </div>
          {groups.map(([title, rows, picker], g) => (
            <div key={title}>
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{letter(g)}. {title}</div>
              {picker}
              <table className="w-full text-xs border border-border">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-3 py-2 text-left w-12">No.</th>
                    <th className="px-3 py-2 text-left">Document</th>
                    <th className="px-3 py-2 text-center w-16">Status</th>
                    <th className="px-3 py-2 text-left w-40">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.label} className="border-t border-border">
                      <td className="px-3 py-2 font-medium text-gray-600">{letter(g)}{i + 1}</td>
                      <td className="px-3 py-2">
                        {r.label}
                        {r.uploaded && <span className="ml-2 text-green-700">{r.doneText || '✓ uploaded'}</span>}
                        {r.tab && <div className="text-[11px] text-gray-400 mt-0.5">→ {r.tab.split(/( and | or )/).map((t, i) => TAB_PATHS[t]
                          ? <Link key={i} to={`${here}/${TAB_PATHS[t]}`} className="text-primary hover:underline">{t}</Link> : t)} {/ and | or /.test(r.tab) ? 'tabs' : 'tab'}</div>}
                      </td>
                      <td className="px-3 py-2 text-center font-semibold">{r.code}</td>
                      <td className="px-3 py-2">
                        <select className="input text-xs py-1" value={remarks[r.label] || ''} onChange={e => setRemark(r.label, e.target.value)} disabled={isSubmitted}>
                          <option value="">Select</option>
                          {REMARKS.map(o => <option key={o}>{o}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          {/* Same box and fieldKey as the FMCS / CRS / ISI renewal checklists */}
          <Field label="Miscellaneous Document" hint="Any other supporting document not covered above — included with the rest when documents are downloaded.">
            <MultiFileUpload fieldKey="checklist_misc" fieldLabel="Miscellaneous Document"
                files={docsFor('checklist_misc')} onUploaded={onDocUploaded} onRemoved={onDocRemoved} />
          </Field>
          <p className="text-xs text-gray-400">The list follows your answers on the other tabs. "✓ uploaded" / "✓ filled in" appears as you complete each item there.</p>
        </div>
      </div>
    </div>
  );
}
