import { Field } from '../../../components/FormField';
import { StateSelect, PlaceInput } from './PesoDoc';

// Shared by every PESO category. "Party Details / Corresponding Details" on PESO's live flameproof application (checked 15 Dec 2026).
// For a new flameproof approval, Rules, Purpose, Form No and Subject have a single valid value, so they are not asked.
// [application key, PESO registration key] — lets the client copy the address already typed on the PESO Account Creation tab
const FROM_REGISTRATION = [
  ['applicantName', 'licenseeName'], ['partyState', 'state'], ['partyDistrict', 'district'],
  ['partyTaluka', 'taluka'], ['partyCity', 'city'], ['partyVillage', 'village'], ['partyPincode', 'pincode'],
  ['partyPhone', 'phone'], ['partyFax', 'fax'], ['partyMobile', 'mobile'], ['partyEmail', 'email'],
];

// PESO's dropdown in front of the address number
const PLOT_TYPES = ['Gut No', 'Khasra No', 'Khata No', 'Plot No', 'Survey No'];

const REQUIRED = [
  ['applicantPerson', 'Applicant Name'],
  ['applicantName', 'Name in which Licence is required'],
  ['partyPlotType', 'Number type (Gut / Khasra / Khata / Plot / Survey No)'],
  ['partyPlotNo', 'Plot / Survey / Door No'],
  ['partyAddress', 'Address Line 1'],
  ['partyState', 'State'],
  ['partyDistrict', 'District'],
  ['partyPincode', 'Pin code'],
  ['partyMobile', 'Mobile'],
  ['partyEmail', 'Email'],
];
// Asked only on PESO's "Site Address" screens (gas cylinders), not on the flameproof one
const SITE_REQUIRED = [['nearestPolice', 'Nearest Police Station'], ['nearestRailway', 'Nearest Railway Station']];

export const partyMissing = (d, site) => {
  const missing = [...REQUIRED, ...(site ? SITE_REQUIRED : [])].filter(([k]) => !d[k]).map(([, l]) => l);
  if (d.partyPincode && !/^\d{6}$/.test(d.partyPincode)) missing.push('Pin code (6 digits)');
  if (d.partyMobile && !/^\d{10}$/.test(d.partyMobile)) missing.push('Mobile (10 digits)');
  if (d.partyEmail && !/^\S+@\S+\.\S+$/.test(d.partyEmail)) missing.push('Email (valid address)');
  return missing;
};

export default function PartyDetails({ formData, updateSection, isSubmitted, site }) {
  const data = formData.application || {};
  const set = (key, val) => updateSection('application', { ...data, [key]: val });
  const reg = formData.registration || {};
  const copyFromRegistration = () => updateSection('application', {
    ...data,
    ...Object.fromEntries(FROM_REGISTRATION.filter(([, from]) => reg[from]).map(([to, from]) => [to, reg[from]])),
    partyAddress: [reg.address1, reg.address2].filter(Boolean).join(', ') || data.partyAddress,
  });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });

  return (
    <div className="card">
      <div className="section-header">Applicant & Party Details</div>
      <div className="p-6 space-y-4">
        {reg.hasPesoId === 'no' && !isSubmitted && (
          <button type="button" onClick={copyFromRegistration} className="btn-secondary text-xs">Copy from PESO Account Creation tab</button>
        )}
        <div className="form-row">
          <Field label="Applicant Name" required hint="Person applying on behalf of the company"><input {...d('applicantPerson')} /></Field>
          <Field label="Name in which Licence is required" required hint="Company name, exactly as on the PESO account"><input {...d('applicantName')} /></Field>
        </div>
        <p className="text-xs text-gray-500">Address in India. The foreign manufacturer's address, if any, is asked separately.</p>
        <div className="form-row">
          <Field label="Plot / Survey / Door No" required>
            <div className="flex gap-2">
              <select {...d('partyPlotType')} className="input w-36">
                <option value="">Select</option>
                {PLOT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
              <input {...d('partyPlotNo')} />
            </div>
          </Field>
          <Field label="Address Line 1" required><input {...d('partyAddress')} /></Field>
        </div>
        <div className="form-row">
          <Field label="State" required><StateSelect {...d('partyState')} /></Field>
          <Field label="District" required><PlaceInput kind="district" state={data.partyState} {...d('partyDistrict')} /></Field>
        </div>
        <div className="form-row">
          <Field label="Taluka / Tahsil"><PlaceInput kind="taluka" state={data.partyState} district={data.partyDistrict} {...d('partyTaluka')} /></Field>
          <Field label="City"><PlaceInput kind="city" state={data.partyState} {...d('partyCity')} /></Field>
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
        {site && (
          <>
            <div className="form-row">
              <Field label="Nearest Police Station" required><input {...d('nearestPolice')} /></Field>
              <Field label="Nearest Railway Station" required><input {...d('nearestRailway')} /></Field>
            </div>
            <Field label="Nearest Port"><input {...d('nearestPort')} /></Field>
          </>
        )}
        <Field label="PESO Office Name" hint="Leave blank if you are not sure. We will select it when filing."><input {...d('partyOffice')} /></Field>
      </div>
    </div>
  );
}
