import { Field } from '../../../components/FormField';
import { PesoDoc, missingDocs } from './PesoDoc';

const DOCS = [
  ['application_signed_form', 'Online application form signed by authorised signatory'],
  ['application_covering_letter', 'Covering letter to the Chief Controller of Explosives'],
];

const REQUIRED = [
  ['applicantName', 'Applicant Company Name'],
  ['manufacturerName', 'Manufacturer Name'],
  ['manufacturerCountry', 'Manufacturer Country'],
  ['origin', 'Camera Origin'],
  ['cameraSeries', 'Camera Series'],
  ['cameraModels', 'Camera Models'],
  ['exMarking', 'Ex Marking'],
  ['signatoryName', 'Authorised Signatory Name'],
  ['signatoryDesignation', 'Authorised Signatory Designation'],
];

ApplicationDetails.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.application || {};
  return [...REQUIRED.filter(([k]) => !d[k]).map(([, l]) => l), ...missingDocs(DOCS, getDocForField)];
};

export default function ApplicationDetails({ formData, updateSection, isSubmitted, ...docProps }) {
  const data = formData.application || {};
  const set = (key, val) => updateSection('application', { ...data, [key]: val });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Applicant & Manufacturer</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Applicant Company Name" required><input {...d('applicantName')} /></Field>
            <Field label="Manufacturer Name" required><input {...d('manufacturerName')} /></Field>
          </div>
          <Field label="Manufacturer Address"><textarea rows={2} {...d('manufacturerAddress')} /></Field>
          <div className="form-row">
            <Field label="Manufacturer Country" required><input {...d('manufacturerCountry')} /></Field>
            <Field label="Camera Origin" required>
              <div className="flex gap-6 pt-2">
                {[['imported', 'Imported'], ['indian', 'Made in India']].map(([v, l]) => (
                  <label key={v} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="radio" checked={data.origin === v} onChange={() => set('origin', v)} disabled={isSubmitted} /> {l}
                  </label>
                ))}
              </div>
            </Field>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Explosion-Proof Camera</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Camera Series" required><input {...d('cameraSeries')} /></Field>
            <Field label="Ex Marking" required hint="As on the certificate, e.g. Ex db IIC T6 Gb"><input {...d('exMarking')} /></Field>
          </div>
          <Field label="Camera Models" required hint="One model per line"><textarea rows={3} {...d('cameraModels')} /></Field>
          <Field label="Applicable Standards" hint="As on the certificate, e.g. IEC 60079-0:2017, IEC 60079-1:2014"><input {...d('standards')} /></Field>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Application</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Authorised Signatory Name" required><input {...d('signatoryName')} /></Field>
            <Field label="Designation" required><input placeholder="e.g. Director" {...d('signatoryDesignation')} /></Field>
          </div>
          <PesoDoc doc={DOCS[0]} required hint="Signed by the authorised signatory, with name and designation" {...docProps} />
          <PesoDoc doc={DOCS[1]} required hint="Mention the camera series and models" {...docProps} />
        </div>
      </div>
    </div>
  );
}
