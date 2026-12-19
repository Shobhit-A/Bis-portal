import { Field } from '../../../components/FormField';
import { PesoDoc, missingDocs } from './PesoDoc';

export const SETS = {
// Per PESO SOP (2025): Indian-made → Indian lab or IECEx; imported → IECEx or EU (EU-based manufacturers only)
  A: { label: 'Set A — IECEx', origins: ['indian', 'imported'], docs: [
    ['certificates_iecex_coc', 'IECEx Certificate of Conformity'],
    ['certificates_iecex_test_report', 'IECEx Test Report'],
    ['certificates_iecex_drawing', 'Certified Drawing'],
  ] },
  B: { label: 'Set B — EU Type Examination (EU-based manufacturers only)', origins: ['imported'], docs: [
    ['certificates_eu_type_exam', 'EU Type Examination Certificate (incl. current schedules and supplements)'],
    ['certificates_eu_test_report', 'ATEX test report'],
    ['certificates_eu_drawing', 'Certified Drawing'],
    ['certificates_eu_pqan', 'Production Quality Assurance / Assessment Notification (QAN)'],
    ['certificates_eu_doc', 'EU Declaration of Conformity (DoC)'],
  ] },
  C: { label: 'Set C — Indian test lab recognised by CCE', origins: ['indian'], docs: [
    ['certificates_lab_certificate', 'Test Certificate from CCE-recognised lab'],
    ['certificates_lab_test_report', 'Test Report from CCE-recognised lab'],
    ['certificates_lab_drawing', 'Certified Drawing'],
  ] },
};

// Conditional (SOP / AV checklist D6, E7): only when the equipment uses separately certified components or is an assembly
export const OPTIONAL = [
  ['certificates_components', 'Component certificates and supporting test evidence (where applicable)'],
  ['certificates_assembly', 'Assembly: component schedule and assembly-level conformity evidence (where applicable)'],
];

export const isAssembled = (formData) => formData.equipment?.approvalType === 'assembled';

export const allowedSets = (formData) => {
  const origin = formData.application?.origin;
  return Object.keys(SETS).filter(k => !origin || SETS[k].origins.includes(origin));
};

Certificates.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.certificates || {};
  const missing = [];
  if (!SETS[d.set] || !allowedSets(formData).includes(d.set)) missing.push('Certificate Set (valid for the equipment origin)');
  else missing.push(...missingDocs(SETS[d.set].docs, getDocForField));
  if (!d.coversWholeCamera) missing.push('Confirmation that the certificate covers the complete equipment');
  if (isAssembled(formData)) missing.push(...missingDocs([OPTIONAL[1]], getDocForField));
  return missing;
};

export default function Certificates({ formData, updateSection, isSubmitted, ...docProps }) {
  const data = formData.certificates || {};
  const set = (key, val) => updateSection('certificates', { ...data, [key]: val });
  const allowed = allowedSets(formData);
  const chosen = allowed.includes(data.set) ? SETS[data.set] : null;
  const origin = formData.application?.origin;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Certificates (any one set)</div>
        <div className="p-6 space-y-4">
          <Field label="Which certificate set are you submitting?" required>
            <div className="space-y-2 pt-1">
              {!origin && <p className="text-xs text-yellow-700">Select the equipment origin on the Application Form tab first.</p>}
              {allowed.map(k => [k, SETS[k]]).map(([k, s]) => (
                <label key={k} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="radio" checked={data.set === k} onChange={() => set('set', k)} disabled={isSubmitted} /> {s.label}
                </label>
              ))}
            </div>
          </Field>
          {chosen && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              {chosen.docs.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps}
                hint={doc[0].endsWith('_drawing') ? 'Several drawings? Combine them into one PDF (e.g. with ilovepdf.com or Adobe) and upload that file.' : undefined} />)}
            </div>
          )}
          <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer pt-2">
            <input type="checkbox" className="mt-0.5" checked={data.coversWholeCamera || false}
              onChange={e => set('coversWholeCamera', e.target.checked)} disabled={isSubmitted} />
            The certificate / report covers the complete equipment and all electrical components in it *
          </label>
          {OPTIONAL.map((doc, i) => <PesoDoc key={doc[0]} doc={doc} required={i === 1 && isAssembled(formData)} {...docProps} />)}
        </div>
      </div>
    </div>
  );
}
