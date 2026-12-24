import { Select } from '../../../components/FormField';
import LabelRow from './LabelRow';

const SALUTATIONS = ['Mr', 'Mrs', 'Ms', 'Dr', 'M/s'];
export const APPLICANT_TYPES = ['Applicant under CRS', 'Applicant under Transition Facilitation (Quality Control) Order'];

AccountDetails.isComplete = (formData) => {
  const d = formData.account || {};
  const missing = [];
  if (!d.userName) missing.push('User Name');
  if (!d.email) missing.push('Email');
  if (!d.password) missing.push('Password');
  if (!d.confirmPassword || d.password !== d.confirmPassword) missing.push('Confirm Password');
  if (!d.salutation) missing.push('Salutation');
  if (!d.name) missing.push('Name');
  if (!d.mobile) missing.push('Mobile No.');
  if (!d.unitName) missing.push('Manufacturing Unit Name');
  return missing;
};

export default function AccountDetails({ formData, updateSection, isSubmitted }) {
  const data = formData.account || {};
  const set = (key, val) => updateSection('account', { ...data, [key]: val });
  const d = (key, placeholder) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input', placeholder });

  const passwordMismatch = data.password && data.confirmPassword && data.password !== data.confirmPassword;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Applicant Type</div>
        <div className="p-6">
          <LabelRow label="Select Applicant Type" required>
            <div className="space-y-2">
              {APPLICANT_TYPES.map(t => (
                <label key={t} className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="radio" name="applicantType" className="mt-0.5" checked={(data.applicantType || APPLICANT_TYPES[0]) === t}
                    onChange={() => set('applicantType', t)} disabled={isSubmitted} />
                  {t}
                </label>
              ))}
            </div>
          </LabelRow>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Basic Details</div>
        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-5">
          <LabelRow label="User Name" required><input {...d('userName', 'Enter User Name')} /></LabelRow>
          <LabelRow label="Email" required><input type="email" {...d('email', 'mail@email.com')} /></LabelRow>
          <LabelRow label="Password" required><input type="password" {...d('password', 'Enter Password')} /></LabelRow>
          <LabelRow label="Confirm Password" required>
            <input type="password" {...d('confirmPassword', 'Re-enter Password')} />
            {passwordMismatch && <p className="text-xs text-red-500 mt-1">Passwords do not match</p>}
          </LabelRow>
          <LabelRow label="Salutation" required>
            <Select value={data.salutation} onChange={v => set('salutation', v)} options={SALUTATIONS} placeholder="--" />
          </LabelRow>
          <LabelRow label="Name" required><input {...d('name', 'Enter name')} /></LabelRow>
          <LabelRow label="Designation"><input {...d('designation', 'Enter your designation')} /></LabelRow>
          <LabelRow label="Mobile No." required><input {...d('mobile', 'Enter Mobile Number')} /></LabelRow>
          <LabelRow label="Company URL"><input {...d('companyUrl', 'Enter Company URL')} /></LabelRow>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Manufacturer Unit Details</div>
        <div className="p-6 max-w-3xl mx-auto">
          <LabelRow label="Manufacturing Unit Name" required><input {...d('unitName')} /></LabelRow>
        </div>
      </div>
    </div>
  );
}
