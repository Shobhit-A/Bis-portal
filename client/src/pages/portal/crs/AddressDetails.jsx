import { Select, FileUpload } from '../../../components/FormField';
import LabelRow from './LabelRow';
import { COUNTRIES } from '../tabs/OrganizationProfile';
import { INDIAN_STATES } from './AirSignatory';

// Wording as on the BIS CRS portal
const ADDR_PROOF_NOTE = 'For proof of name and address of manufacturing unit, kindly upload a valid government issued document in which name and address of the manufacturing unit to be clearly reflected along with reflection of manufacturing activity for products related to Registration Scheme. Documents like ISO certificates may be submitted in addition to above, if scope of manufacturing is not clear from above mentioned document. However only ISO document will not be accepted for the purpose of address proof.';

// Same list as "Type of Document" in server/src/services/excelTemplateDropdowns.json
const ADDR_PROOF_TYPES = [
  'Factory Licence',
  'GST Registration Certificate',
  'Udyam / MSME Registration Certificate',
  'Consent to Operate (Pollution Control Board)',
  'Trade Licence / Industrial Licence',
  'Business Licence (outside India)',
  'Certificate of Incorporation / Company Registration',
];
const WRITE_MANUALLY = 'Other (write manually)';

const PDF_ONLY = { 'application/pdf': ['.pdf'] };

AddressDetails.isComplete = (formData, getDocForField) => {
  const d = formData.address || {};
  const missing = [];
  if (!d.mfgEmail) missing.push('Manufacturing Unit Email');
  if (!d.mfgAddress) missing.push('Manufacturing Unit Address');
  if (!d.mfgState) missing.push('Manufacturing Unit State');
  if (!d.mfgZip) missing.push('Manufacturing Unit Zip Code');
  if (!d.mfgContact) missing.push('Manufacturing Unit Contact No.');
  if (!d.corrEmail) missing.push('Correspondence Email');
  if (!d.corrAddress) missing.push('Correspondence Address');
  if (!d.corrState) missing.push('Correspondence State');
  if (!d.corrZip) missing.push('Correspondence Zip Code');
  if (!d.corrContact) missing.push('Correspondence Contact No.');
  if (!getDocForField('address_auth_doc')) missing.push('Address Authentication Document');
  if (!d.addrProofDocType) missing.push('Type of Document');
  return missing;
};

export default function AddressDetails({ formData, updateSection, getDocForField, onDocUploaded, onDocRemoved, isSubmitted }) {
  const data = formData.address || {};
  const set = (key, val) => updateSection('address', { ...data, [key]: val });
  // The answer is always in addrProofDocType; addrProofDocManual only says it was typed. An old typed answer counts as typed.
  const docTypeManual = data.addrProofDocManual || (data.addrProofDocType && !ADDR_PROOF_TYPES.includes(data.addrProofDocType));
  const d = (key, placeholder) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input', placeholder });

  const copyFromManufacturing = () => {
    updateSection('address', {
      ...data,
      corrEmail: data.mfgEmail || '',
      corrAddress: data.mfgAddress || '',
      corrCountry: data.mfgCountry || '',
      corrState: data.mfgState || '',
      corrZip: data.mfgZip || '',
      corrFax: data.mfgFax || '',
      corrContact: data.mfgContact || '',
      sameAsManufacturing: true,
    });
  };

  // Email, address, country, state, zip, fax and contact for one address (prefix mfg or corr)
  const addressRows = (p) => (
    <>
      <LabelRow label="Email" required><input type="email" {...d(`${p}Email`, 'mail@email.com')} /></LabelRow>
      <LabelRow label="Address" required>
        <textarea className="input" rows={5} value={data[`${p}Address`] || ''} onChange={e => set(`${p}Address`, e.target.value)} disabled={isSubmitted} />
      </LabelRow>
      <LabelRow label="Country" required>
        <Select value={data[`${p}Country`] || 'India'} onChange={v => set(`${p}Country`, v)} options={COUNTRIES} />
      </LabelRow>
      <LabelRow label="State" required>
        <Select value={data[`${p}State`]} onChange={v => set(`${p}State`, v)} options={INDIAN_STATES} placeholder="Select State" />
      </LabelRow>
      <LabelRow label="Zip Code" required><input {...d(`${p}Zip`)} /></LabelRow>
      <LabelRow label="Fax No."><input {...d(`${p}Fax`)} /></LabelRow>
      <LabelRow label="Contact No." required><input {...d(`${p}Contact`)} /></LabelRow>
    </>
  );

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Address of the Manufacturing Unit (Product manufactured by)</div>
        <div className="p-6 space-y-5 max-w-3xl mx-auto">{addressRows('mfg')}</div>
      </div>

      <div className="card">
        <div className="section-header">Address for Correspondence</div>
        <div className="p-6 space-y-5 max-w-3xl mx-auto">
          <LabelRow label="">
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" checked={data.sameAsManufacturing || false}
                onChange={e => { set('sameAsManufacturing', e.target.checked); if (e.target.checked) copyFromManufacturing(); }}
                disabled={isSubmitted} />
              Same as Manufacturing Unit Address
            </label>
          </LabelRow>
          {addressRows('corr')}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Correspondence Address</div>
        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-6">
            <span className="text-sm text-gray-700">Correspondence Address<span className="required"> *</span></span>
            {['Office', 'Manufacturing Unit'].map(opt => (
              <label key={opt} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="radio" name="correspondenceSelection" checked={(data.correspondenceSelection || 'Office') === opt}
                  onChange={() => set('correspondenceSelection', opt)} disabled={isSubmitted} />
                {opt}
              </label>
            ))}
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 mb-2">Address Authentication of Manufacturing Unit<span className="required"> *</span></div>
            <FileUpload fieldKey="address_auth_doc" fieldLabel="Address Authentication"
              accept={PDF_ONLY} acceptLabel="PDF files only" maxSizeMB={20}
              existingDoc={getDocForField('address_auth_doc')} onUploaded={onDocUploaded} onRemoved={onDocRemoved} />
            <p className="text-xs text-gray-500 mt-2">(.pdf file of upto 20 MB)</p>
          </div>

          <div className="text-sm text-gray-700 bg-gray-50 border border-border rounded p-4">
            <span className="font-semibold">Note:</span> {ADDR_PROOF_NOTE}
          </div>

          <div className="max-w-3xl mx-auto">
            <LabelRow label="Type of Document" required>
              <Select value={docTypeManual ? WRITE_MANUALLY : data.addrProofDocType}
                onChange={v => updateSection('address', { ...data, addrProofDocManual: v === WRITE_MANUALLY, addrProofDocType: v === WRITE_MANUALLY ? '' : v })}
                options={[...ADDR_PROOF_TYPES, WRITE_MANUALLY]} placeholder="Select Type of Document" />
              {docTypeManual &&
                <input {...d('addrProofDocType', 'Write the name of the document')} className="input mt-2" />}
            </LabelRow>
          </div>
        </div>
      </div>
    </div>
  );
}
