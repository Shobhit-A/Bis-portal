import { Field } from '../../../../components/FormField';
import { PesoDoc, missingDocs } from '../PesoDoc';
import PartyDetails, { partyMissing } from '../PartyDetails';
import { sectionFields, missingFields, Warning } from '../gas/fields';
import { PURPOSES, TYPES, STATUSES, APP_DOCS, PRIOR_APPROVAL, LICENCE, CONSENT, licenceForm, hasLicence, isAlteration } from './smpv';

const REQUIRED = [
  ['smpvPurpose', 'Purpose of storage'],
  ['smpvType', 'Application Type'],
  ['smpvStatus', 'Status of Applicant'],
  ['signatoryDesignation', 'Applicant Designation'],
];
// Form AS-1 item 4: where the vessels are, which may differ from the postal address above it
const PREMISES = [
  ['premisesPlot', 'Premises: Plot / Survey / Khasra / Gat No'],
  ['premisesVillage', 'Premises: Town / Village'],
  ['premisesTaluka', 'Premises: Tahsil / Taluka / Mandal'],
  ['premisesPolice', 'Premises: Police Station'],
  ['premisesDistrict', 'Premises: District'],
  ['premisesState', 'Premises: State'],
  ['premisesPincode', 'Premises: PIN Code'],
];
const PRIOR = [['priorApprovalNo', 'Prior Approval No'], ['priorApprovalDate', 'Prior Approval Date']];
const LICENCE_FIELDS = [['licenceNo', 'Licence No'], ['licenceExpiry', 'Licence Valid Until']];

SmpvApplication.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.application || {};
  const t = d.smpvType;
  const missing = [...missingFields(d, [...REQUIRED, ...PREMISES]), ...partyMissing(d)];
  if (d.premisesPincode && !/^\d{6}$/.test(d.premisesPincode)) missing.push('Premises: PIN Code (6 digits)');
  if (t === 'grant') missing.push(...missingFields(d, PRIOR), ...missingDocs([PRIOR_APPROVAL], getDocForField));
  if (hasLicence(formData)) missing.push(...missingFields(d, LICENCE_FIELDS), ...missingDocs([LICENCE], getDocForField));
  if (isAlteration(formData) && !d.changeDetails) missing.push('Changes to the premises');
  if (t === 'transfer') {
    if (!d.transferFrom) missing.push('Present Licensee');
    missing.push(...missingDocs([CONSENT], getDocForField));
  }
  return [...missing, ...missingDocs(APP_DOCS, getDocForField)];
};

// Rendered inside ApplicationDetails, below the PESO category picker
export default function SmpvApplication({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, d, radios } = sectionFields('application', { formData, updateSection, isSubmitted });
  const copyAddress = () => updateSection('application', {
    ...data, premisesPlot: data.partyPlotNo, premisesVillage: data.partyVillage || data.partyCity, premisesTaluka: data.partyTaluka,
    premisesPolice: data.nearestPolice, premisesDistrict: data.partyDistrict, premisesState: data.partyState, premisesPincode: data.partyPincode,
  });
  const form = licenceForm(formData);
  return (
    <>
      <div className="card">
        <div className="section-header">Licence & Application Type</div>
        <div className="p-6 space-y-4">
          <Field label="What will the gas be stored for?" required hint={form ? `PESO licence form: ${form}` : 'This decides the PESO licence form'}>
            <select className="input" value={data.smpvPurpose || ''} onChange={e => updateSection('application', { ...data, smpvPurpose: e.target.value })} disabled={isSubmitted}>
              <option value="">Select purpose</option>
              {PURPOSES.map(([v, l, f]) => <option key={v} value={v}>{l} ({f})</option>)}
            </select>
          </Field>
          {form === 'LS-1C' && <Warning>PESO's fee schedule does not list Form LS-1C separately. We will confirm the fee before you pay.</Warning>}
          <Field label="This application is for" required hint="A new site first needs prior approval of its plans. The licence is applied for once the vessels are installed and certified.">
            {radios('smpvType', TYPES)}
          </Field>
          {data.smpvType === 'grant' && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              <div className="form-row">
                <Field label={PRIOR[0][1]} required><input {...d('priorApprovalNo')} /></Field>
                <Field label={PRIOR[1][1]} required><input type="date" {...d('priorApprovalDate')} /></Field>
              </div>
              <PesoDoc doc={PRIOR_APPROVAL} required {...docProps} />
            </div>
          )}
          {hasLicence(formData) && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              <div className="form-row">
                <Field label={LICENCE_FIELDS[0][1]} required hint="e.g. S/HO/MH/03/1234"><input {...d('licenceNo')} /></Field>
                <Field label={LICENCE_FIELDS[1][1]} required hint="Licences run to 30 September of their last year"><input type="date" {...d('licenceExpiry')} /></Field>
              </div>
              {data.smpvType === 'transfer' && (
                <>
                  <Field label="Present Licensee" required hint="Name on the licence now"><input {...d('transferFrom')} /></Field>
                  <PesoDoc doc={CONSENT} required {...docProps} />
                </>
              )}
              {isAlteration(formData) && (
                <Field label="Changes to the premises" required hint="What is added, removed or changed, and why. Mark new items red and removed items yellow on the drawings.">
                  <textarea rows={3} {...d('changeDetails')} />
                </Field>
              )}
              <PesoDoc doc={LICENCE} required {...docProps} />
            </div>
          )}
          <Field label="Status of Applicant" required>{radios('smpvStatus', STATUSES)}</Field>
        </div>
      </div>

      <PartyDetails formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} />

      <div className="card">
        <div className="section-header">Premises Where the Vessels Are</div>
        <div className="p-6 space-y-4">
          {!isSubmitted && <button type="button" onClick={copyAddress} className="btn-secondary text-xs">Same as the address above</button>}
          <div className="form-row">
            <Field label="Plot / Survey / Khasra / Gat No" required><input {...d('premisesPlot')} /></Field>
            <Field label="Town / Village" required><input {...d('premisesVillage')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Tahsil / Taluka / Mandal" required><input {...d('premisesTaluka')} /></Field>
            <Field label="Police Station" required><input {...d('premisesPolice')} /></Field>
          </div>
          <div className="form-row">
            <Field label="District" required><input {...d('premisesDistrict')} /></Field>
            <Field label="State" required><input {...d('premisesState')} /></Field>
          </div>
          <div className="form-row">
            <Field label="PIN Code" required><input inputMode="numeric" maxLength={6} {...d('premisesPincode')} /></Field>
            <div />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Form AS-1</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Applicant Designation" required hint="Printed below the signature. The applicant's name is taken from above."><input placeholder="e.g. Director" {...d('signatoryDesignation')} /></Field>
            <Field label="Petroleum already stored at the premises" hint="Kind and quantity, if any"><input {...d('petroleumStored')} /></Field>
          </div>
          <Field label="Other licences held for these premises" hint="Under the SMPV(U) or Petroleum Rules: licence number and licensee name"><textarea rows={2} {...d('otherLicences')} /></Field>
          {APP_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
        </div>
      </div>
    </>
  );
}
