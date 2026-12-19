import { Field } from '../../../components/FormField';
import { PesoDoc, missingDocs, StateSelect, PlaceInput } from './PesoDoc';

// Step 1 mirrors PESO's "User Registration (New Licensee)" screen (online.peso.gov.in/PesoOnline), which creates the PESO User ID.
// Step 2 mirrors the NSWS "User Registration Details" step (nsws.gov.in user guide), which asks for that ID.
// The PESO password is never collected here.
export const RULES = [
  ['petroleum', 'Petroleum Rules 2002'],
  ['gas_cylinders', 'Gas Cylinders Rules 2016'],
  ['smpv', 'SMPV (U) Rules 2016'],
  ['petroleum_gc_smpv', 'Petroleum Rules 2002 / Gas Cylinders Rules 2016 / SMPV (U) Rules 2016'],
  ['calcium_carbide', 'Calcium Carbide Rule 1987'],
];
// The rule that goes with each PESO category. Ticked for the client until they change any box themselves.
// Keep in step with RULE_FOR_CATEGORY in server/src/services/excelExport.js.
const RULE_FOR_CATEGORY = { ex_electrical: 'petroleum', gas_cylinders: 'gas_cylinders', gas_import: 'gas_cylinders', gas_cylinder_units: 'gas_cylinders', smpv: 'smpv' };
export const tickedRules = (formData) => {
  const own = formData.registration?.rules;
  if (own) return own;
  const rule = RULE_FOR_CATEGORY[formData.application?.category];
  return rule ? { [rule]: true } : {};
};
// Marked "Yes" against a previous PESO approval on the Document Checklist (Ex E6, or the gas forms' previous approval row):
// such a client already has a PESO account, so the New Licensee registration is not offered
export const hasPreviousApproval = (formData) =>
  Object.entries(formData.checklist || {}).some(([label, remark]) => /previous PESO approval/i.test(label) && remark === 'Yes');
const APPLICANT_TYPES = ['Company', 'Partnership Firm', 'Individual', 'Society', 'Government'];
const COMPANY_CATEGORIES = ['Private Limited', 'Public Limited', 'Limited Liability Partnership', 'Central Government Undertaking', 'State Government Undertaking', 'Other'];
const PREFIXES = ['M/s', 'Mr.', 'Mrs.', 'Ms.'];
export const TRANSACTIONS = ['Renewal', 'Amendment', 'Duplicate'];
// Asked of every client who already has a PESO User ID, whatever the category
export const PREVIOUS_CERT = ['registration_previous_certificate', 'Previous PESO certificate / approval'];

// Compulsory fields (*) on PESO's "Licensee Details" registration screen
const REQUIRED_NEW = [
  ['applicantType', 'Applicant Type'],
  ['licenseeName', 'Name of Licensee'],
  ['address1', 'Address Correspondence Line 1'],
  ['state', 'State'],
  ['district', 'District'],
  ['pincode', 'Pincode'],
  ['mobile', 'Mobile No'],
  ['email', 'Email Id'],
  ['userId', 'New User ID'],
];

Registration.isComplete = (formData, getDocForField = () => null) => {
  const d = { ...formData.registration, ...(hasPreviousApproval(formData) && { hasPesoId: 'yes' }) };
  const missing = [];
  if (!d.hasPesoId) missing.push('Do you have a PESO User ID?');
  else if (d.hasPesoId === 'yes') {
    if (!d.pesoUserId) missing.push('PESO User ID');
    missing.push(...missingDocs([PREVIOUS_CERT], getDocForField));
  }
  else {
    missing.push(...REQUIRED_NEW.filter(([k]) => !d[k]).map(([, l]) => l));
    if (d.pincode && !/^\d{6}$/.test(d.pincode)) missing.push('Pincode (6 digits)');
    if (d.mobile && !/^\d{10}$/.test(d.mobile)) missing.push('Mobile No (10 digits)');
    if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) missing.push('Email Id (valid address)');
    if (!RULES.some(([k]) => tickedRules(formData)[k])) missing.push('Application Under Rule');
  }
  if (!d.nswsType) missing.push('NSWS: New or Existing Licensee');
  if (d.nswsType === 'existing') {
    if (!d.pesoDockey) missing.push('PESO DOCKEY');
    if (!d.transactionType) missing.push('Transaction Type');
  }
  if (d.pan && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(d.pan)) missing.push('PAN (format ABCDE1234F)');
  return missing;
};

export default function Registration({ formData, updateSection, isSubmitted, ...docProps }) {
  const previous = hasPreviousApproval(formData);
  const data = { ...formData.registration, ...(previous && { hasPesoId: 'yes' }) };
  const set = (key, val) => updateSection('registration', { ...data, [key]: val });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });
  const select = (key, options) => (
    <select {...d(key)}>
      <option value="">Select</option>
      {options.map(o => <option key={o}>{o}</option>)}
    </select>
  );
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
        <div className="section-header">Step 1 — PESO User ID</div>
        <div className="p-6 space-y-4">
          <p className="text-xs text-gray-500">
            A PESO User ID is needed before the application. If you do not have one, we will register you on PESO's portal with the details below.
          </p>
          {previous ? (
            <p className="text-sm text-blue-800 bg-blue-50 border border-blue-200 rounded p-3">
              You marked a previous PESO approval on the Document Checklist, so you already have a PESO account. Enter its User ID below.
            </p>
          ) : (
            <Field label="Do you already have a PESO User ID?" required>
              {radios('hasPesoId', [['yes', 'Yes'], ['no', 'No, register me as a New Licensee']])}
            </Field>
          )}
          {data.hasPesoId === 'yes' && (
            <Field label="PESO User ID" required hint="User ID only. Never share your PESO password in this form.">
              <input {...d('pesoUserId')} />
            </Field>
          )}
          {data.hasPesoId === 'yes' && (
            <PesoDoc doc={PREVIOUS_CERT} required hint="Your earlier PESO certificate, approval or licence. If you have several, put them in one PDF." {...docProps} />
          )}
        </div>
      </div>

      {data.hasPesoId === 'no' && (
        <>
          <div className="card">
            <div className="section-header">Licensee Details</div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-blue-800 bg-blue-50 border border-blue-200 rounded p-3">
                These details are for an <span className="font-semibold">Indian company</span>. PESO issues the account and licence only to an Indian entity. If the manufacturer is outside India, enter the details of its Indian agent or subsidiary.
              </p>
              <div className="form-row">
                <Field label="Applicant Type" required>{select('applicantType', APPLICANT_TYPES)}</Field>
                {data.applicantType === 'Company' && <Field label="Category">{select('companyCategory', COMPANY_CATEGORIES)}</Field>}
              </div>
              <Field label="Name of Licensee (as printed / required on Licence)" required>
                <div className="flex gap-2">
                  <select className="input w-24" value={data.namePrefix || 'M/s'} onChange={e => set('namePrefix', e.target.value)} disabled={isSubmitted}>
                    {PREFIXES.map(p => <option key={p}>{p}</option>)}
                  </select>
                  <input {...d('licenseeName')} />
                </div>
              </Field>
              <Field label="Address Correspondence Line 1" required hint="This address will appear on the licence"><textarea rows={2} {...d('address1')} /></Field>
              <Field label="Address Correspondence Line 2"><textarea rows={2} {...d('address2')} /></Field>
              <div className="form-row">
                <Field label="State" required><StateSelect {...d('state')} /></Field>
                <Field label="District" required><PlaceInput kind="district" state={data.state} {...d('district')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Taluka / Tahsil"><PlaceInput kind="taluka" state={data.state} district={data.district} {...d('taluka')} /></Field>
                <Field label="City"><PlaceInput kind="city" state={data.state} {...d('city')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Village / Town"><input {...d('village')} /></Field>
                <Field label="Pincode" required><input inputMode="numeric" maxLength={6} {...d('pincode')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Phone No" hint="+91, with STD code, e.g. 0129-4001010"><input {...d('phone')} /></Field>
                <Field label="Mobile No" required hint="+91, 10 digits"><input inputMode="numeric" maxLength={10} {...d('mobile')} /></Field>
              </div>
              <div className="form-row">
                <Field label="FAX No" hint="+91, with STD code"><input {...d('fax')} /></Field>
                <Field label="Email Id" required hint="PESO sends the account activation link here (check spam too)"><input type="email" {...d('email')} /></Field>
              </div>
              <Field label="Web Site" hint="e.g. http://xxx.com"><input {...d('website')} /></Field>
            </div>
          </div>

          <div className="card">
            <div className="section-header">Application Under Rule</div>
            <div className="p-6 space-y-2">
              <p className="text-xs text-gray-500 mb-2">Ticked for you from the PESO category you chose. Tick more only if you will also apply under other rules.</p>
              {RULES.map(([k, l]) => (
                <label key={k} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={!!tickedRules(formData)[k]} disabled={isSubmitted}
                    onChange={e => set('rules', { ...tickedRules(formData), [k]: e.target.checked })} /> {l}
                </label>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="section-header">User Details</div>
            <div className="p-6 space-y-4">
              <Field label="Please enter a new User ID" required hint="We will check availability on PESO's portal and tell you if it is taken">
                <input {...d('userId')} />
              </Field>
              <p className="text-xs text-gray-500">
                Do not enter a password here. PESO requires 6–10 characters with at least one digit, one capital letter and one of @#$%^&+=.
              </p>
            </div>
          </div>
        </>
      )}

      <div className="card">
        <div className="section-header">Step 2 — NSWS Application (nsws.gov.in)</div>
        <div className="p-6 space-y-4">
          <Field label="Are you a new or existing licensee on NSWS?" required>
            {radios('nswsType', [['new', 'New Licensee (fresh application)'], ['existing', 'Existing Licensee (renewal / amendment / discrepancy reply)']])}
          </Field>
          {data.nswsType === 'existing' && (
            <div className="form-row">
              <Field label="PESO DOCKEY" required hint="Doc key, as on the licence or discrepancy letter, e.g. P15256"><input {...d('pesoDockey')} /></Field>
              <Field label="Transaction Type" required hint="For a discrepancy reply, choose the same type as the original application">
                {select('transactionType', TRANSACTIONS)}
              </Field>
            </div>
          )}
          <Field label="PAN of the Licensee (company / firm)" hint="The PAN of the company or firm in whose name the licence will be, not a director's personal PAN. For a proprietorship, the proprietor's PAN. Asked by NSWS."><input maxLength={10} {...d('pan')} /></Field>
        </div>
      </div>
    </div>
  );
}
