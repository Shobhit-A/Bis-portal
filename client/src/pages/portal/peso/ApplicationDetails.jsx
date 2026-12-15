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
  ['ex_electrical', 'Petroleum Rules, 2002 — Ex electrical equipment for hazardous areas', true],
  ['petroleum', 'Petroleum Rules, 2002 — Storage / transport licences', false],
  ['gas_cylinders', 'Gas Cylinders Rules, 2016 — Cylinders, valves and regulators', false],
  ['smpv', 'SMPV(U) Rules, 2016 — Static and mobile pressure vessels', false],
  ['explosives', 'Explosives Rules, 2008 — Explosives', false],
  ['ammonium_nitrate', 'Ammonium Nitrate Rules, 2012', false],
  ['calcium_carbide', 'Calcium Carbide Rules, 1987', false],
];
export const PRODUCT_TYPES = ['Camera / CCTV', 'Motor', 'Light fitting', 'Junction box', 'Control station / panel', 'Sensor / transmitter', 'Other'];

export const isRenewal = (formData) => ['amendment', 'revalidation'].includes(formData.application?.applicationType);

// "Party Details / Corresponding Details" on PESO's live flameproof application (checked 15 Dec 2026).
// For a new approval, Rules, Purpose, Form No and Subject have a single valid value, so they are not asked.
// [application key, PESO registration key] — lets the client copy the address already typed on the Registration tab
const FROM_REGISTRATION = [
  ['applicantName', 'licenseeName'], ['partyState', 'state'], ['partyDistrict', 'district'],
  ['partyTaluka', 'taluka'], ['partyCity', 'city'], ['partyVillage', 'village'], ['partyPincode', 'pincode'],
  ['partyPhone', 'phone'], ['partyFax', 'fax'], ['partyMobile', 'mobile'], ['partyEmail', 'email'],
];

const REQUIRED = [
  ['category', 'PESO Category'],
  ['productType', 'Product Type'],
  ['applicationType', 'Application Type'],
  ['applicantPerson', 'Applicant Name'],
  ['applicantName', 'Name in which License is required'],
  ['partyPlotNo', 'Plot / Survey / Door No'],
  ['partyAddress', 'Address Line 1'],
  ['partyState', 'State'],
  ['partyDistrict', 'District'],
  ['partyPincode', 'Pin code'],
  ['partyMobile', 'Mobile'],
  ['partyEmail', 'Email'],
  ['manufacturerName', 'Manufacturer Name'],
  ['manufacturerAddress', 'Manufacturer Registered Address'],
  ['factoryAddress', 'Factory Address'],
  ['manufacturerCountry', 'Manufacturer Country'],
  ['origin', 'Equipment Origin'],
  ['cameraSeries', 'Product Series'],
  ['productDescription', 'Product Description & Intended Use'],
  ['signatoryName', 'Authorised Signatory Name'],
  ['signatoryDesignation', 'Authorised Signatory Designation'],
];

ApplicationDetails.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.application || {};
  const missing = [...REQUIRED.filter(([k]) => !d[k]).map(([, l]) => l), ...missingDocs([...DOCS, PROFILE], getDocForField)];
  if (d.partyPincode && !/^\d{6}$/.test(d.partyPincode)) missing.push('Pin code (6 digits)');
  if (d.partyMobile && !/^\d{10}$/.test(d.partyMobile)) missing.push('Mobile (10 digits)');
  if (d.partyEmail && !/^\S+@\S+\.\S+$/.test(d.partyEmail)) missing.push('Email (valid address)');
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
  const reg = formData.registration || {};
  const copyFromRegistration = () => updateSection('application', {
    ...data,
    ...Object.fromEntries(FROM_REGISTRATION.filter(([, from]) => reg[from]).map(([to, from]) => [to, reg[from]])),
    partyAddress: [reg.address1, reg.address2].filter(Boolean).join(', ') || data.partyAddress,
  });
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
        <div className="section-header">Applicant & Party Details</div>
        <div className="p-6 space-y-4">
          {reg.hasPesoId === 'no' && !isSubmitted && (
            <button type="button" onClick={copyFromRegistration} className="btn-secondary text-xs">Copy from PESO Registration tab</button>
          )}
          <div className="form-row">
            <Field label="Applicant Name" required hint="Person applying on behalf of the company"><input {...d('applicantPerson')} /></Field>
            <Field label="Name in which License is required" required hint="Company name, exactly as on the PESO account"><input {...d('applicantName')} /></Field>
          </div>
          <p className="text-xs text-gray-500">Address in India. For a foreign manufacturer, the foreign address goes in the next section.</p>
          <div className="form-row">
            <Field label="Plot / Survey / Door No" required><input {...d('partyPlotNo')} /></Field>
            <Field label="Address Line 1" required><input {...d('partyAddress')} /></Field>
          </div>
          <div className="form-row">
            <Field label="State" required><input {...d('partyState')} /></Field>
            <Field label="District" required><input {...d('partyDistrict')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Taluka / Tahsil"><input {...d('partyTaluka')} /></Field>
            <Field label="City"><input {...d('partyCity')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Village / Town"><input {...d('partyVillage')} /></Field>
            <Field label="Pin code" required><input inputMode="numeric" maxLength={6} {...d('partyPincode')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Mobile" required hint="10 digits, without +91"><input inputMode="numeric" maxLength={10} {...d('partyMobile')} /></Field>
            <Field label="Email" required><input type="email" {...d('partyEmail')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Phone" hint="With STD code"><input {...d('partyPhone')} /></Field>
            <Field label="Fax"><input {...d('partyFax')} /></Field>
          </div>
          <Field label="PESO Office Name" hint="Leave blank if you are not sure. We will select it when filing."><input {...d('partyOffice')} /></Field>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Manufacturer</div>
        <div className="p-6 space-y-4">
          <Field label="Manufacturer Name" required><input {...d('manufacturerName')} /></Field>
          <div className="form-row">
            <Field label="Manufacturer Registered Address" required><textarea rows={2} {...d('manufacturerAddress')} /></Field>
            <Field label="Complete Factory Address" required><textarea rows={2} {...d('factoryAddress')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Manufacturer Country" required><input {...d('manufacturerCountry')} /></Field>
            <Field label="Equipment Origin" required hint="Manufacturer Type on PESO: Foreign or Indian">{radios('origin', [['imported', 'Imported'], ['indian', 'Made in India']])}</Field>
          </div>
          {data.origin === 'imported' && (
            <>
              <p className="text-xs text-gray-500">Foreign address details, as PESO asks for them</p>
              <div className="form-row">
                <Field label="Foreign City"><input {...d('manufacturerCity')} /></Field>
                <Field label="Zip / Pin Code"><input {...d('manufacturerZip')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Manufacturer Email"><input type="email" {...d('manufacturerEmail')} /></Field>
                <Field label="Manufacturer Phone" hint="With country and area code"><input {...d('manufacturerPhone')} /></Field>
              </div>
            </>
          )}
          <PesoDoc doc={PROFILE} required {...docProps} />
        </div>
      </div>

      <div className="card">
        <div className="section-header">Product</div>
        <div className="p-6 space-y-4">
          <Field label="Product Series" required><input {...d('cameraSeries')} /></Field>
          <Field label="Product Description & Intended Use" required><textarea rows={3} {...d('productDescription')} /></Field>
          <p className="text-xs text-gray-500">Models, Ex data and standards go on the next tab, Equipment Details.</p>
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
