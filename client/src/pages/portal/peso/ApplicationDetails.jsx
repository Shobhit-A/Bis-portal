import { Download } from 'lucide-react';
import { Field } from '../../../components/FormField';
import { PesoDoc, missingDocs, CountrySelect } from './PesoDoc';
import PartyDetails, { partyMissing } from './PartyDetails';
import GasApplication from './gas/GasApplication';
import { isGas } from './gas/gas';
import ImportApplication from './gasimport/ImportApplication';
import { isImport } from './gasimport/gasImport';
import SmpvApplication from './smpv/SmpvApplication';
import { isSmpv } from './smpv/smpv';

export const DOCS = [
  ['application_signed_form', 'Application form signed by authorised signatory'],
  ['application_covering_letter', 'Covering letter to the Chief Controller of Explosives (with inward number and document index)'],
];
export const PROFILE = ['application_company_profile', 'Manufacturer company profile and business registration / incorporation'];
export const PREVIOUS = ['application_previous_approval', 'Previous PESO approval'];

// PESO approvals are grouped by the rules they fall under; only the ones marked true are built so far
export const CATEGORIES = [
  ['ex_electrical', 'Petroleum Rules, 2002 — Ex electrical equipment for hazardous areas', true],
  ['petroleum', 'Petroleum Rules, 2002 — Storage / transport licences', false],
  ['gas_cylinders', 'Gas Cylinders Rules, 2016 — Valves and regulators', true],
  ['gas_import', 'Gas Cylinders Rules, 2016 — Licence to import cylinders, valves and LPG regulators', true],
  ['gas_cylinder_units', 'Gas Cylinders Rules, 2016 — Manufacture of cylinders', true],
  ['smpv', 'SMPV(U) Rules, 2016 — Licence to store gas in pressure vessels (LS-1A / LS-1B)', true],
  ['explosives', 'Explosives Rules, 2008 — Explosives', false],
  ['ammonium_nitrate', 'Ammonium Nitrate Rules, 2012', false],
  ['calcium_carbide', 'Calcium Carbide Rules, 1987', false],
];
// Plain-language examples for clients who don't know the PESO rule names. Only categories that are built.
// [category, products, what the approval is for]
const CATEGORY_HELP = [
  ['ex_electrical',
    'Flameproof / explosion-proof (Ex) electrical equipment: CCTV cameras, motors, light fittings, junction boxes, push-button and control stations, control panels, sensors and transmitters, switches, plugs and sockets.',
    'Approval to sell or use the equipment in hazardous areas where flammable gas or vapour may be present: refineries, petrol pumps, oil & gas sites, chemical, pharma and paint plants.'],
  ['gas_cylinders',
    'Cylinder valves (for LPG, oxygen, nitrogen, CO₂, acetylene, CNG and other gases) and gas regulators, including LPG regulators.',
    'Design approval to make the valve or regulator, or to supply it from abroad, for use on gas cylinders in India.'],
  ['gas_import',
    'Gas cylinders, cylinder valves and LPG regulators made outside India.',
    'Licence for the Indian importer to bring them into India.'],
  ['gas_cylinder_units',
    'Gas cylinders: LPG, CNG, oxygen, nitrogen, CO₂, acetylene, other industrial or medical gas cylinders, and fire extinguisher cylinders.',
    'Approval for the factory to manufacture the cylinders, in India or abroad, for filling and use in India.'],
  ['smpv',
    'Fixed storage tanks (pressure vessels) holding liquid oxygen, nitrogen, argon, CO₂, LPG, ammonia and other compressed or liquefied gases.',
    'Licence to store the gas at your site: hospitals, factories, gas filling and LPG bottling plants, and Auto LPG stations.'],
];
export const PRODUCT_TYPES = ['Camera / CCTV', 'Motor', 'Light fitting', 'Junction box', 'Control station / panel', 'Sensor / transmitter', 'Other'];

// PESO circular FLP/General/2025 (10 Sep 2025): approvals stay valid until the standard or design changes, and expired ones
// need a fresh approval. 'revalidation' is no longer offered; it is only recognised on forms submitted before this change.
export const isRenewal = (formData) => ['amendment', 'revalidation'].includes(formData.application?.applicationType);

const REQUIRED = [
  ['category', 'PESO Category'],
  ['productType', 'Product Type'],
  ['applicationType', 'Application Type'],
  ['manufacturerName', 'Manufacturer Name'],
  ['manufacturerAddress', 'Manufacturer Registered Address'],
  ['factoryAddress', 'Factory Address'],
  ['manufacturerCountry', 'Manufacturer Country'],
  ['origin', 'Where is the equipment made?'],
  ['cameraSeries', 'Product Series'],
  ['productDescription', 'Product Description & Intended Use'],
  ['signatoryName', 'Authorised Signatory Name'],
  ['signatoryDesignation', 'Authorised Signatory Designation'],
];

// Also shown on the Document Checklist until a category is chosen, because the later tabs depend on it
export function CategorySelect({ formData, updateSection, isSubmitted }) {
  const data = formData.application || {};
  return (
    <Field label="Which PESO approval is this?" required>
      <select className="input" value={data.category || ''} onChange={e => updateSection('application', { ...data, category: e.target.value })} disabled={isSubmitted}>
        <option value="">Select category</option>
        {CATEGORIES.map(([v, l, built]) => <option key={v} value={v} disabled={!built}>{l}{built ? '' : ' (coming soon)'}</option>)}
      </select>
      {!isSubmitted && (
        <details className="mt-3 text-sm" open={!data.category}>
          <summary className="cursor-pointer text-primary font-medium">Not sure which one? See examples</summary>
          <div className="mt-2 space-y-2">
            {CATEGORY_HELP.map(([v, products, purpose]) => (
              <div key={v} className="flex items-start justify-between gap-3 border rounded-md p-3">
                <div className="space-y-1">
                  <div className="font-medium text-gray-800">{CATEGORIES.find(([k]) => k === v)[1]}</div>
                  <div className="text-gray-600"><span className="font-medium text-gray-700">Products: </span>{products}</div>
                  <div className="text-gray-600"><span className="font-medium text-gray-700">Used for: </span>{purpose}</div>
                </div>
                <button type="button" className="btn-secondary text-xs whitespace-nowrap" onClick={() => updateSection('application', { ...data, category: v })}>
                  {data.category === v ? 'Selected' : 'Choose this'}
                </button>
              </div>
            ))}
            <p className="text-gray-500">Still not sure? Email <a href="mailto:info@absoluteveritas.com" className="text-primary underline">info@absoluteveritas.com</a> with your product details and we will tell you.</p>
          </div>
        </details>
      )}
    </Field>
  );
}

ApplicationDetails.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.application || {};
  if (isGas(formData)) return GasApplication.isComplete(formData, getDocForField);
  if (isImport(formData)) return ImportApplication.isComplete(formData, getDocForField);
  if (isSmpv(formData)) return SmpvApplication.isComplete(formData, getDocForField);
  const missing = [...REQUIRED.filter(([k]) => !d[k]).map(([, l]) => l), ...partyMissing(d), ...missingDocs([DOCS[1], PROFILE], getDocForField)];
  if (d.applicationType === 'revalidation') missing.push('Application Type (revalidation is no longer available)');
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
          <CategorySelect formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} />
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

      {isGas(formData) ? <GasApplication formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} {...docProps} />
        : isImport(formData) ? <ImportApplication formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} {...docProps} />
        : isSmpv(formData) ? <SmpvApplication formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} {...docProps} /> : <>
      <div className="card">
        <div className="section-header">Application Type</div>
        <div className="p-6 space-y-4">
          <Field label="This application is for" required hint="Most PESO approvals stay valid until the product's standard or design changes. If your approval has already expired, choose New approval.">
            {radios('applicationType', [['new', 'New approval'], ['amendment', 'Change in approved design or standard'], ...(isSubmitted && data.applicationType === 'revalidation' ? [['revalidation', 'Revalidation']] : [])])}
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

      <PartyDetails formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} />

      <div className="card">
        <div className="section-header">Manufacturer</div>
        <div className="p-6 space-y-4">
          <Field label="Manufacturer Name" required><input {...d('manufacturerName')} /></Field>
          <div className="form-row">
            <Field label="Manufacturer Registered Address" required><textarea rows={2} {...d('manufacturerAddress')} /></Field>
            <Field label="Complete Factory Address" required><textarea rows={2} {...d('factoryAddress')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Manufacturer Country" required><CountrySelect {...d('manufacturerCountry')}
              onChange={e => updateSection('application', { ...data, manufacturerCountry: e.target.value, ...(e.target.value && { origin: e.target.value === 'India' ? 'indian' : 'imported' }) })} /></Field>
            <Field label="Where is the equipment made?" required>{radios('origin', [['imported', 'Outside India (imported)'], ['indian', 'Made in India']])}</Field>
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
          {/* Optional: NSWS creates this form only after we fill the application there (PESO's own portal now redirects new applications to NSWS), so a client can't have it yet */}
          <PesoDoc doc={DOCS[0]} hint="We will send you this form after we fill your application on the National Single Window portal (nsws.gov.in). Sign it, write your name and designation under the signature, and upload it here." {...docProps} />
          <a href="/templates/PESO_Ex_Online_Application_Sample.pdf" target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline -mt-2">
            <Download size={13} /> View Sample Application Form (PESO)
          </a>
          <PesoDoc doc={DOCS[1]} required hint="Mention the product series and models" {...docProps} />
          <a href="/templates/PESO_Ex_Covering_Letter_Format.docx" download
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
            <Download size={13} /> Download Covering Letter Format (Template)
          </a>
        </div>
      </div>
      </>}
    </div>
  );
}
