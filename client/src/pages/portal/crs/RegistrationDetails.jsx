import { Info } from 'lucide-react';
import AccountDetails from './AccountDetails';
import AddressDetails from './AddressDetails';

RegistrationDetails.isComplete = (formData, getDocForField) => [
  ...AccountDetails.isComplete(formData, getDocForField),
  ...AddressDetails.isComplete(formData, getDocForField),
];

// Laid out like the BIS CRS portal's "Organization Registration" page: notes, then the
// account and address sections (two existing components composed, not duplicated).
export default function RegistrationDetails(props) {
  return (
    <div className="space-y-6">
      <div className="border-l-4 border-primary bg-sky-50 rounded p-5 text-sm text-gray-700 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-primary text-base"><Info size={18} /> Important Notes:</div>
        <p>• Every applicant needs to register.</p>
        <p>• Please ensure that you have gone through the Registration Guidelines.</p>
        <p>• Password should contain uppercase letters, lowercase letters, numbers and special characters.</p>
        <p className="font-semibold pt-1">* Mandatory Fields</p>
      </div>
      <AccountDetails {...props} />
      <AddressDetails {...props} />
    </div>
  );
}
