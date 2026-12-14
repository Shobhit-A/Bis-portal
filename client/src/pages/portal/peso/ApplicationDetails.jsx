import { Field } from '../../../components/FormField';
import { PesoDoc, missingDocs } from './PesoDoc';

export const DOCS = [
  ['application_signed_form', 'Online application form signed by authorised signatory'],
  ['application_covering_letter', 'Covering letter to the Chief Controller of Explosives'],
];
export const PROFILE = ['application_company_profile', 'Manufacturer company profile and business registration / incorporation'];
export const PREVIOUS = ['application_previous_approval', 'Previous PESO approval'];

// PESO approvals are grouped by the rules they fall under; only Ex electrical is built so far
export const CATEGORIES = [
  ['ex_electrical', 'Petroleum Rules, 2002 — Ex electrical equipment for hazardous areas (Rule 106)', true],
  ['petroleum', 'Petroleum Rules, 2002 — Storage / transport licences', false],
  ['gas_cylinders', 'Gas Cylinders Rules, 2016 — Cylinders, valves and regulators', false],
  ['smpv', 'SMPV(U) Rules, 2016 — Static and mobile pressure vessels', false],
  ['explosives', 'Explosives Rules, 2008 — Explosives', false],
  ['ammonium_nitrate', 'Ammonium Nitrate Rules, 2012', false],
  ['calcium_carbide', 'Calcium Carbide Rules, 1987', false],
];
export const PRODUCT_TYPES = ['Camera / CCTV', 'Motor', 'Light fitting', 'Junction box', 'Control station / panel', 'Sensor / transmitter', 'Other'];

export const isRenewal = (formData) => ['amendment', 'revalidation'].includes(formData.application?.applicationType);

const REQUIRED = [
  ['category', 'PESO Category'],
  ['productType', 'Product Type'],
  ['applicationType', 'Application Type'],
  ['applicantName', 'Applicant Company Name'],
  ['manufacturerName', 'Manufacturer Name'],
  ['manufacturerAddress', 'Manufacturer Registered Address'],
  ['factoryAddress', 'Factory Address'],
  ['manufacturerCountry', 'Manufacturer Country'],
  ['origin', 'Equipment Origin'],
  ['cameraSeries', 'Product Series'],
  ['cameraModels', 'Models'],
  ['productDescription', 'Product Description & Intended Use'],
  ['exMarking', 'Ex Marking'],
  ['protectionConcept', 'Protection Concept'],
  ['gasGroup', 'Gas Group'],
  ['zone', 'Zone'],
  ['epl', 'EPL'],
  ['tempClass', 'Temperature Class'],
  ['ambientRange', 'Ambient Temperature Range'],
  ['ipRating', 'IP Rating'],
  ['standards', 'Applicable Standards'],
  ['signatoryName', 'Authorised Signatory Name'],
  ['signatoryDesignation', 'Authorised Signatory Designation'],
];

ApplicationDetails.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.application || {};
  const missing = [...REQUIRED.filter(([k]) => !d[k]).map(([, l]) => l), ...missingDocs([...DOCS, PROFILE], getDocForField)];
  if (d.productType === 'Other' && !d.productTypeOther) missing.push('Product Type (specify)');
  if (isRenewal(formData)) {
    if (!d.changeDetails) missing.push('Change Details');
    missing.push(...missingDocs([PREVIOUS], getDocForField));
  }
  return missing;
};

export default function ApplicationDetails({ formData, updateSection, isSubmitted, ...docProps }) {
  const data = formData.application || {};
  const set = (key, val) => updateSection('application', { ...data, [key]: val });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });
  const radios = (key, options) => (
    <div className="flex flex-wrap gap-6 pt-2">
      {options.map(([v, l]) => (
        <label key={v} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input type="radio" checked={data[key] === v} onChange={() => set(key, v)} disabled={isSubmitted} /> {l}
        </label>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">PESO Category</div>
        <div className="p-6 space-y-4">
          <Field label="Which PESO approval is this?" required>
            <select className="input" value={data.category || ''} onChange={e => set('category', e.target.value)} disabled={isSubmitted}>
              <option value="">Select category</option>
              {CATEGORIES.map(([v, l, built]) => <option key={v} value={v} disabled={!built}>{l}{built ? '' : ' (coming soon)'}</option>)}
            </select>
          </Field>
          {data.category === 'ex_electrical' && (
            <div className="form-row">
              <Field label="Product Type" required>
                <select className="input" value={data.productType || ''} onChange={e => set('productType', e.target.value)} disabled={isSubmitted}>
                  <option value="">Select product type</option>
                  {PRODUCT_TYPES.map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>
              {data.productType === 'Other' && <Field label="Specify Product" required><input {...d('productTypeOther')} /></Field>}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Application Type</div>
        <div className="p-6 space-y-4">
          <Field label="This application is for" required>
            {radios('applicationType', [['new', 'New approval'], ['amendment', 'Amendment'], ['revalidation', 'Revalidation']])}
          </Field>
          {isRenewal(formData) && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              <PesoDoc doc={PREVIOUS} required {...docProps} />
              <Field label="Change Details" required hint="What has changed since the previous approval (models, standards, address, etc.)">
                <textarea rows={3} {...d('changeDetails')} />
              </Field>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Applicant & Manufacturer</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Applicant Company Name" required><input {...d('applicantName')} /></Field>
            <Field label="Manufacturer Name" required><input {...d('manufacturerName')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Manufacturer Registered Address" required><textarea rows={2} {...d('manufacturerAddress')} /></Field>
            <Field label="Complete Factory Address" required><textarea rows={2} {...d('factoryAddress')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Manufacturer Country" required><input {...d('manufacturerCountry')} /></Field>
            <Field label="Equipment Origin" required>{radios('origin', [['imported', 'Imported'], ['indian', 'Made in India']])}</Field>
          </div>
          <PesoDoc doc={PROFILE} required {...docProps} />
        </div>
      </div>

      <div className="card">
        <div className="section-header">Ex Equipment</div>
        <div className="p-6 space-y-4">
          <Field label="Product Series" required><input {...d('cameraSeries')} /></Field>
          <Field label="Models" required hint="One model per line, with the certificate number that covers it"><textarea rows={3} {...d('cameraModels')} /></Field>
          <Field label="Product Description & Intended Use" required><textarea rows={3} {...d('productDescription')} /></Field>
          <div className="form-row">
            <Field label="Ex Marking" required hint="As on the certificate, e.g. Ex db IIC T6 Gb"><input {...d('exMarking')} /></Field>
            <Field label="Protection Concept" required hint="e.g. Flameproof (Ex d)"><input {...d('protectionConcept')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Gas Group" required hint="e.g. IIC"><input {...d('gasGroup')} /></Field>
            <Field label="Zone" required hint="e.g. Zone 1 & 2"><input {...d('zone')} /></Field>
          </div>
          <div className="form-row">
            <Field label="EPL" required hint="e.g. Gb"><input {...d('epl')} /></Field>
            <Field label="Temperature Class" required hint="e.g. T6"><input {...d('tempClass')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Ambient Temperature Range" required hint="e.g. -40°C to +60°C"><input {...d('ambientRange')} /></Field>
            <Field label="IP Rating" required hint="e.g. IP66/IP68"><input {...d('ipRating')} /></Field>
          </div>
          <Field label="Special Conditions of Use (X) / Restrictions" hint="Leave blank if the certificate has no X conditions"><textarea rows={2} {...d('specialConditions')} /></Field>
          <Field label="Applicable Standards" required hint="With editions, as on the certificate, e.g. IEC 60079-0:2017, IEC 60079-1:2014"><input {...d('standards')} /></Field>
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
          <PesoDoc doc={DOCS[1]} required hint="Mention the product series and models" {...docProps} />
        </div>
      </div>
    </div>
  );
}
