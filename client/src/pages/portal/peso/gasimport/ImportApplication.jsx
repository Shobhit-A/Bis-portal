import { Field } from '../../../../components/FormField';
import { PesoDoc, missingDocs, CountrySelect } from '../PesoDoc';
import PartyDetails, { partyMissing } from '../PartyDetails';
import { sectionFields, missingFields, Warning } from '../gas/fields';
import { PRODUCTS, APP_DOCS, EXISTING, PERMISSION, isFilled, isCylinder, isAmendment, isWhole } from './gasImport';

const REQUIRED = [
  ['importProduct', 'What will you import?'],
  ['importType', 'Application Type'],
  ['transport', 'Import By'],
  ['originCountry', 'Country of Origin'],
  ['importPort', 'Port of Import'],
  ['importReason', 'Reason for Import'],
  ['applicantAge', "Applicant's Age"],
  ['applicantCalling', "Applicant's Occupation"],
];
const AMENDMENT = [
  ['existingLicenceNo', 'Existing Licence No'],
  ['changeDetails', 'Change Details'],
];

// Rules 33 and 34
const transportWarning = (formData) => {
  const { transport, importProduct } = formData.application || {};
  if (transport === 'Land' && importProduct && (isFilled(formData) || !isCylinder(formData))) return 'Import by land needs permission from the Central Government for each case.';
  if (transport === 'Air' && isFilled(formData)) return 'Import of filled cylinders by air needs permission from the Director General of Civil Aviation for each case.';
  return null;
};

ImportApplication.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.application || {};
  const missing = [...missingFields(d, REQUIRED), ...partyMissing(d, true)];
  if (d.applicantAge && !isWhole(d.applicantAge)) missing.push("Applicant's Age (number)");
  if (isAmendment(formData)) {
    missing.push(...missingFields(d, AMENDMENT));
    if (!isWhole(d.feePaid)) missing.push('Fee Paid for the Existing Licence (whole rupees)');
    missing.push(...missingDocs([EXISTING], getDocForField));
  }
  return [...missing, ...missingDocs(APP_DOCS, getDocForField)];
};

// Rendered inside ApplicationDetails, below the PESO category picker
export default function ImportApplication({ formData, updateSection, isSubmitted, ...docProps }) {
  const { d, radios } = sectionFields('application', { formData, updateSection, isSubmitted });
  const warning = transportWarning(formData);
  return (
    <>
      <div className="card">
        <div className="section-header">Import Details</div>
        <div className="p-6 space-y-4">
          <Field label="What will you import?" required hint="PESO gives separate licences for cylinders and for valves, so please use one form for each">{radios('importProduct', PRODUCTS)}</Field>
          <Field label="This application is for" required hint="An import licence is valid for up to one year">{radios('importType', [['new', 'New licence'], ['amendment', 'Amendment of an existing licence']])}</Field>
          {isAmendment(formData) && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              <div className="form-row">
                <Field label="Existing Licence No" required><input {...d('existingLicenceNo')} /></Field>
                <Field label="Fee Paid for the Existing Licence (₹)" required hint="Used to work out the amendment fee"><input type="number" min="1" {...d('feePaid')} /></Field>
              </div>
              <Field label="Change Details" required><textarea rows={3} {...d('changeDetails')} /></Field>
              <PesoDoc doc={EXISTING} required {...docProps} />
            </div>
          )}
          <Field label="Import By" required>{radios('transport', ['Sea', 'Air', 'Land'])}</Field>
          {warning && (
            <>
              <Warning>{warning} Please check with us before continuing.</Warning>
              <PesoDoc doc={PERMISSION} hint="Upload if you already have it" {...docProps} />
            </>
          )}
          <div className="form-row">
            <Field label="Country of Origin" required><CountrySelect {...d('originCountry')} /></Field>
            <Field label="Port of Import" required hint="Where the goods will enter India"><input {...d('importPort')} /></Field>
          </div>
          <Field label="Reason for Import" required><textarea rows={3} {...d('importReason')} /></Field>
        </div>
      </div>

      <PartyDetails formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} site />

      <div className="card">
        <div className="section-header">Form B</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Applicant's Age" required><input type="number" min="18" {...d('applicantAge')} /></Field>
            <Field label="Applicant's Occupation" required hint="Called “calling” on Form B, e.g. Director or Importer"><input {...d('applicantCalling')} /></Field>
          </div>
          {APP_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
        </div>
      </div>
    </>
  );
}
