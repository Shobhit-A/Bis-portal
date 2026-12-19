import { Field } from '../../../components/FormField';
import { TableSection } from '../tabs/ManagementDetails';
import { certNumbers, MAX_CERTIFICATES, MAX_CERTIFICATES_NOTE } from './TechnicalFee';

// Mirrors the "Equipment Detail", "Equipment Details" and "Components Details" screens of PESO's
// online Flame Proof Equipment application (Help_Operational_Guidline_For_Flame_Proof_Equipment.pdf).
export const APPROVAL_TYPES = [['individual', 'Individual Item Approval'], ['assembled', 'Assembled Equipment Approval']];
export const PROTECTIONS = ['Flame Proof', 'Increased Safety', 'Others (heat tracers)', 'Intrinsically Safe', 'Encapsulated', 'Non Sparking', 'Oil Immersed', 'Optical Radiation', 'Pressurised', 'Sand Filled', 'Special Protection', 'Others'];
export const ZONES = ['Zone 0', 'Zone 1', 'Zone 2'];
const GAS_GROUPS = ['General', 'IIA', 'IIB', 'IIC', 'IIA/IIB', 'IIB + H2', 'I (Mining)'];
const TEMP_CLASSES = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];

export const EQUIPMENT_COLS = [
  { key: 'model', label: 'Model / Catalogue *' },
  { key: 'protection', label: 'Safety Protection *', placeholder: 'e.g. Ex db IIC T6 Gb' },
  { key: 'agency', label: 'Agency *', placeholder: 'Certifying body' },
  { key: 'certNo', label: 'Certificate No' },
  { key: 'certDate', label: 'Certificate Date', type: 'date' },
  { key: 'drawingNo', label: 'Drawing Nos.' },
  { key: 'revisionNo', label: 'Revision No.' },
  { key: 'drawingDate', label: 'Drawing Date', type: 'date' },
];
export const COMPONENT_COLS = (models) => [
  { key: 'equipment', label: 'Equipment *', type: 'select', options: models },
  { key: 'type', label: 'Type *', placeholder: 'e.g. Component' },
  { key: 'make', label: 'Make' },
  { key: 'model', label: 'Model / Catalogue' },
  { key: 'protection', label: 'Type of Safety Protection' },
  { key: 'agency', label: 'Testing Agency' },
  { key: 'certNo', label: 'Certification No' },
  { key: 'certDate', label: 'Certificate Date', type: 'date' },
];
// PESO's "Document & Drawing" section. Optional: certified drawings also come in on the Test Certificates tab.
export const DOC_DRAWING_COLS = [
  { key: 'docType', label: 'Type', type: 'select', options: ['Drawing', 'Certificate', 'Test Report', 'Other'] },
  { key: 'title', label: 'Document / Drawing Name' },
  { key: 'number', label: 'Document / Drawing No.' },
  { key: 'revisionNo', label: 'Revision No.' },
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'file', label: 'File', type: 'file', fieldKey: 'equipment_docdrawing' },
];

const REQUIRED = [
  ['approvalType', 'Approval Type'],
  ['gasGroup', 'Gas Group'],
  ['tempClass', 'Temperature Class'],
  ['exMarking', 'Ex Marking'],
  ['epl', 'EPL'],
  ['ambientRange', 'Ambient Temperature Range'],
  ['ipRating', 'IP Rating'],
  ['standards', 'Applicable Standards'],
];

EquipmentDetails.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.equipment || {};
  const missing = REQUIRED.filter(([k]) => !d[k]).map(([, l]) => l);
  if (!PROTECTIONS.some(p => d.protections?.[p])) missing.push('Types of Safety Protection');
  if (!ZONES.some(z => d.zones?.[z])) missing.push('Zones');
  const rows = (d.items || []).filter(r => Object.values(r).some(Boolean));
  if (!rows.length) missing.push('Equipment Details (at least one model)');
  else if (rows.some(r => !r.model || !r.protection || !r.agency)) missing.push('Equipment Details (Model, Safety Protection and Agency on every row)');
  if (certNumbers(formData).size > MAX_CERTIFICATES) missing.push(`Equipment Details (maximum ${MAX_CERTIFICATES} different certificates per application)`);
  if ((d.components || []).some(r => Object.values(r).some(Boolean) && (!r.equipment || !r.type))) missing.push('Components Details (Equipment and Type on every row)');
  // PESO's Document & Drawing section takes a file with every entry
  if ((d.docDrawings || []).some((r, i) => Object.values(r).some(Boolean) && !getDocForField(`equipment_docdrawing_${i}`))) missing.push('Document & Drawing (upload the file on every row you filled in)');
  return missing;
};

export default function EquipmentDetails({ formData, updateSection, isSubmitted, getDocForField, onDocUploaded, onDocRemoved }) {
  const data = formData.equipment || {};
  const set = (key, val) => updateSection('equipment', { ...data, [key]: val });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });
  const checks = (key, options) => (
    <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
      {options.map(o => (
        <label key={o} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input type="checkbox" checked={!!data[key]?.[o]} disabled={isSubmitted}
            onChange={e => set(key, { ...data[key], [o]: e.target.checked })} /> {o}
        </label>
      ))}
    </div>
  );
  const select = (key, options) => (
    <select {...d(key)}>
      <option value="">Select</option>
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  );
  const items = data.items?.length ? data.items : [{}];
  const models = items.map(r => r.model).filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Ex Protection Details</div>
        <div className="p-6 space-y-4">
          <Field label="Approval Type" required hint="Assembled: several certified items built into one equipment">
            <div className="flex flex-wrap gap-6 pt-2">
              {APPROVAL_TYPES.map(([v, l]) => (
                <label key={v} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="radio" checked={data.approvalType === v} onChange={() => set('approvalType', v)} disabled={isSubmitted} /> {l}
                </label>
              ))}
            </div>
          </Field>
          <Field label="Types of Safety Protection" required>{checks('protections', PROTECTIONS)}</Field>
          <Field label="Zones" required>{checks('zones', ZONES)}</Field>
          <div className="form-row">
            <Field label="Gas Group" required>{select('gasGroup', GAS_GROUPS)}</Field>
            <Field label="Temperature Class" required>{select('tempClass', TEMP_CLASSES)}</Field>
          </div>
          <div className="form-row">
            <Field label="Ex Marking" required hint="As on the certificate, e.g. Ex db IIC T6 Gb"><input {...d('exMarking')} /></Field>
            <Field label="EPL" required hint="e.g. Gb"><input {...d('epl')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Ambient Temperature Range" required hint="e.g. -40°C to +60°C"><input {...d('ambientRange')} /></Field>
            <Field label="IP Rating" required hint="e.g. IP66/IP68"><input {...d('ipRating')} /></Field>
          </div>
          <Field label="Applicable Standards" required hint="With editions, e.g. IS/IEC 60079-0:2017, IS/IEC 60079-1:2014"><input {...d('standards')} /></Field>
          <Field label="Special Conditions of Use (X) / Restrictions" hint="Leave blank if the certificate has no X conditions"><textarea rows={2} {...d('specialConditions')} /></Field>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Equipment Details</div>
        <div className="p-6">
          <TableSection rows={items} setRows={rows => set('items', rows)} cols={EQUIPMENT_COLS} isSubmitted={isSubmitted}
            note="One row per model. Enter the main certificate for each model: IECEx CoC, EU Type Examination Certificate, or the Indian lab certificate." />
          {certNumbers(formData).size > MAX_CERTIFICATES && !isSubmitted && (
            <div className="bg-red-50 border border-red-300 rounded px-4 py-3 text-xs text-red-700 mt-3">{MAX_CERTIFICATES_NOTE}</div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Components Details</div>
        <div className="p-6">
          {models.length ? (
            <TableSection rows={data.components || []} setRows={rows => set('components', rows)} cols={COMPONENT_COLS(models)} isSubmitted={isSubmitted}
              note="Separately certified components fitted in the equipment (e.g. cable glands, terminals). Leave empty if none." />
          ) : <p className="text-xs text-gray-500">Add a model under Equipment Details first.</p>}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Document & Drawing</div>
        <div className="p-6">
          <TableSection rows={data.docDrawings || []} setRows={rows => set('docDrawings', rows)} cols={DOC_DRAWING_COLS} isSubmitted={isSubmitted}
            getDocForField={getDocForField} onDocUploaded={onDocUploaded} onDocRemoved={onDocRemoved}
            note="One row per drawing or document for PESO's Document & Drawing section. Leave empty if the certified drawings are already on the Test Certificates tab." />
        </div>
      </div>
    </div>
  );
}
