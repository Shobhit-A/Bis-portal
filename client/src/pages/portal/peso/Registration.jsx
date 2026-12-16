import { Field } from '../../../components/FormField';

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
const APPLICANT_TYPES = ['Company', 'Partnership Firm', 'Individual', 'Society', 'Government'];
const COMPANY_CATEGORIES = ['Private Limited', 'Public Limited', 'Limited Liability Partnership', 'Central Government Undertaking', 'State Government Undertaking', 'Other'];
const PREFIXES = ['M/s', 'Mr.', 'Ms.', 'Dr.'];
export const TRANSACTIONS = ['Renewal', 'Amendment', 'Duplicate'];

// NSWS makes all address parts mandatory, so they are required here too
const REQUIRED_NEW = [
  ['applicantType', 'Applicant Type'],
  ['licenseeName', 'Name of Licensee'],
  ['address1', 'Address Line 1'],
  ['address2', 'Address Line 2'],
  ['state', 'State'],
  ['district', 'District'],
  ['taluka', 'Taluka / Tehsil'],
  ['city', 'City'],
  ['village', 'Village / Town'],
  ['pincode', 'Pincode'],
  ['mobile', 'Mobile No'],
  ['email', 'Email Id'],
  ['userId', 'Preferred PESO User ID'],
];

Registration.isComplete = (formData) => {
  const d = formData.registration || {};
  const missing = [];
  if (!d.hasPesoId) missing.push('Do you have a PESO User ID?');
  else if (d.hasPesoId === 'yes') { if (!d.pesoUserId) missing.push('PESO User ID'); }
  else {
    missing.push(...REQUIRED_NEW.filter(([k]) => !d[k]).map(([, l]) => l));
    if (d.pincode && !/^\d{6}$/.test(d.pincode)) missing.push('Pincode (6 digits)');
    if (d.mobile && !/^\d{10}$/.test(d.mobile)) missing.push('Mobile No (10 digits)');
    if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) missing.push('Email Id (valid address)');
    if (!RULES.some(([k]) => d.rules?.[k])) missing.push('Application Under Rule');
  }
  if (!d.nswsType) missing.push('NSWS: New or Existing Licensee');
  if (d.nswsType === 'existing') {
    if (!d.pesoDockey) missing.push('PESO DOCKEY');
    if (!d.transactionType) missing.push('Transaction Type');
  }
  if (d.pan && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(d.pan)) missing.push('PAN (format ABCDE1234F)');
  return missing;
};

export default function Registration({ formData, updateSection, isSubmitted }) {
  const data = formData.registration || {};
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
          <Field label="Do you already have a PESO User ID?" required>
            {radios('hasPesoId', [['yes', 'Yes'], ['no', 'No, register me as a New Licensee']])}
          </Field>
          {data.hasPesoId === 'yes' && (
            <Field label="PESO User ID" required hint="User ID only. Never share your PESO password in this form.">
              <input {...d('pesoUserId')} />
            </Field>
          )}
        </div>
      </div>

      {data.hasPesoId === 'no' && (
        <>
          <div className="card">
            <div className="section-header">Licensee Details</div>
            <div className="p-6 space-y-4">
              <div className="form-row">
                <Field label="Applicant Type" required>{select('applicantType', APPLICANT_TYPES)}</Field>
                {data.applicantType === 'Company' && <Field label="Category">{select('companyCategory', COMPANY_CATEGORIES)}</Field>}
              </div>
              <Field label="Name of Licensee" required hint="Exactly as it should be printed on the licence">
                <div className="flex gap-2">
                  <select className="input w-24" value={data.namePrefix || 'M/s'} onChange={e => set('namePrefix', e.target.value)} disabled={isSubmitted}>
                    {PREFIXES.map(p => <option key={p}>{p}</option>)}
                  </select>
                  <input {...d('licenseeName')} />
                </div>
              </Field>
              <p className="text-xs text-gray-500">Correspondence address. This address will appear on the licence.</p>
              <div className="form-row">
                <Field label="Address Line 1" required><input {...d('address1')} /></Field>
                <Field label="Address Line 2" required><input {...d('address2')} /></Field>
              </div>
              <div className="form-row">
                <Field label="State" required><input {...d('state')} /></Field>
                <Field label="District" required><input {...d('district')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Taluka / Tehsil" required><input {...d('taluka')} /></Field>
                <Field label="City" required><input {...d('city')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Village / Town" required><input {...d('village')} /></Field>
                <Field label="Pincode" required><input inputMode="numeric" maxLength={6} {...d('pincode')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Mobile No" required hint="10 digits, without +91"><input inputMode="numeric" maxLength={10} {...d('mobile')} /></Field>
                <Field label="Phone No" hint="With STD code"><input {...d('phone')} /></Field>
              </div>
              <div className="form-row">
                <Field label="Email Id" required hint="PESO sends the account activation link here (check spam too)"><input type="email" {...d('email')} /></Field>
                <Field label="FAX No"><input {...d('fax')} /></Field>
              </div>
              <Field label="Web Site"><input placeholder="https://example.com" {...d('website')} /></Field>
            </div>
          </div>

          <div className="card">
            <div className="section-header">Application Under Rule</div>
            <div className="p-6 space-y-2">
              <p className="text-xs text-gray-500 mb-2">For Ex electrical equipment, tick Petroleum Rules 2002. For gas cylinders, valves and regulators, tick Gas Cylinders Rules 2016.</p>
              {RULES.map(([k, l]) => (
                <label key={k} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={!!data.rules?.[k]} disabled={isSubmitted}
                    onChange={e => set('rules', { ...data.rules, [k]: e.target.checked })} /> {l}
                </label>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="section-header">User Details</div>
            <div className="p-6 space-y-4">
              <Field label="Preferred PESO User ID" required hint="We will check availability on PESO's portal and tell you if it is taken">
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
          <Field label="Please select" required>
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
          <Field label="PAN" hint="Asked by NSWS"><input maxLength={10} {...d('pan')} /></Field>
        </div>
      </div>
    </div>
  );
}
