import { Field } from '../../../../components/FormField';
import { PesoDoc, missingDocs, CountrySelect } from '../PesoDoc';
import PartyDetails, { partyMissing } from '../PartyDetails';
import { PRODUCTS, TYPES, APP_DOCS, PREVIOUS, ISSUED, asksIssued, isRegulator, isCylinderUnit, isForeign, isNewUnit, needsFullDetails } from './gas';
import { sectionFields, missingFields, Warning } from './fields';

const REQUIRED = [
  ['gasProduct', 'Product'],
  ['gasType', 'Application Type'],
  ['origin', 'Manufacturer Type'],
  ['manufacturerName', 'Manufacturer Name'],
  ['manufacturerCountry', 'Manufacturer Country'],
  ['factoryAddress', 'Complete Manufacturing Address'],
  ['signatoryName', 'Authorised Person Name'],
  ['signatoryDesignation', 'Authorised Person Designation'],
];
const FOREIGN = [['manufacturerEmail', 'Manufacturer Email'], ['manufacturerPhone', 'Manufacturer Phone']];

// A revalidation is filed on a company request letter (own tab), not on Schedule III
const appDocs = (formData) => (needsFullDetails(formData) ? APP_DOCS : []);
const hasPrevious = (formData) => !!formData.application?.gasType && !isNewUnit(formData);

GasApplication.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.application || {};
  const missing = [...missingFields(d, isCylinderUnit(formData) ? REQUIRED.slice(1) : REQUIRED), ...partyMissing(d, true)];
  if (!isCylinderUnit(formData) && d.gasProduct === 'Valve' && !d.directValve) missing.push('Does the valve connect directly to a gas cylinder?');
  if (asksIssued(formData) && !d.approvalIssued) missing.push('How was the existing approval issued?');
  if (isForeign(formData)) missing.push(...missingFields(d, FOREIGN));
  if (hasPrevious(formData)) {
    if (!d.previousApprovalNo) missing.push('Previous Approval No');
    if (isRegulator(formData) && !d.previousApprovalDate) missing.push('Previous Approval Date');
    missing.push(...missingDocs([PREVIOUS], getDocForField));
  }
  if (d.gasType === 'Change in approved design' && !d.changeDetails) missing.push('Change Details');
  return [...missing, ...missingDocs(appDocs(formData), getDocForField)];
};

// Rendered inside ApplicationDetails, below the PESO category picker
export default function GasApplication({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, d, radios } = sectionFields('application', { formData, updateSection, isSubmitted });
  return (
    <>
      <div className="card">
        <div className="section-header">Product & Application Type</div>
        <div className="p-6 space-y-4">
          {!isCylinderUnit(formData) && <Field label="Product" required>{radios('gasProduct', PRODUCTS)}</Field>}
          {!isCylinderUnit(formData) && data.gasProduct === 'Valve' && (
            <Field label="Does the valve connect directly to a gas cylinder?" required>{radios('directValve', ['Yes', 'No'])}</Field>
          )}
          {!isCylinderUnit(formData) && data.gasProduct === 'Valve' && data.directValve === 'No' && (
            <Warning>PESO approval under the Gas Cylinders Rules applies only to valves that connect directly to a gas cylinder. Please check with us before continuing.</Warning>
          )}
          <Field label="This application is for" required>{radios('gasType', TYPES)}</Field>
          {hasPrevious(formData) && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              <div className="form-row">
                <Field label="Previous Approval No" required><input {...d('previousApprovalNo')} /></Field>
                <Field label="Previous Approval Date" required={isRegulator(formData)}><input type="date" {...d('previousApprovalDate')} /></Field>
              </div>
              {data.gasType === 'Change in approved design' && (
                <Field label="Change Details" required hint="All intended changes, with the old drawing number"><textarea rows={3} {...d('changeDetails')} /></Field>
              )}
              <PesoDoc doc={PREVIOUS} required {...docProps} />
            </div>
          )}
          <Field label="Manufacturer Type" required>{radios('origin', [['indian', 'Indian'], ['imported', 'Foreign']])}</Field>
          {asksIssued(formData) && (
            <Field label="How was the existing approval issued?" required hint="PESO has no online record of paper approvals, so the design and manufacturing details must be entered again">{radios('approvalIssued', ISSUED)}</Field>
          )}
          {isForeign(formData) && <p className="text-xs text-gray-500">PESO requires the foreign manufacturer itself to be the applicant, with a named Indian importer.</p>}
        </div>
      </div>

      <PartyDetails formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} site />

      <div className="card">
        <div className="section-header">Manufacturer</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Manufacturer Name" required><input {...d('manufacturerName')} /></Field>
            <Field label="Manufacturer Country" required><CountrySelect {...d('manufacturerCountry')} /></Field>
          </div>
          <Field label="Complete Manufacturing Address" required><textarea rows={2} {...d('factoryAddress')} /></Field>
          <div className="form-row">
            <Field label="Manufacturer Email" required={isForeign(formData)}><input type="email" {...d('manufacturerEmail')} /></Field>
            <Field label="Manufacturer Phone" required={isForeign(formData)} hint="With country and area code"><input {...d('manufacturerPhone')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Authorised Person Name" required><input {...d('signatoryName')} /></Field>
            <Field label="Authorised Person Designation" required><input {...d('signatoryDesignation')} /></Field>
          </div>
          {appDocs(formData).map((doc, i) => (
            <PesoDoc key={doc[0]} doc={doc} required {...docProps}
              hint={i === 0 ? 'State the purpose, product type, manufacturing code and address, past experience, and whether it is a new unit, new design or design change' : undefined} />
          ))}
        </div>
      </div>
    </>
  );
}
