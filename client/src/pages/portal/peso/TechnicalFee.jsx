import { Field } from '../../../components/FormField';
import { ParticleButton } from '../../../components/ParticleButton';
import { PesoDoc, missingDocs } from './PesoDoc';

const FEE_PER_CERTIFICATE = 2000;
// PESO SOP lists these as one item; split so clients can upload their existing separate files
export const TECH_DOCS = [
  ['technical_manpower', 'Manufacturing technical personnel list with functions and qualifications'],
  ['technical_equipment_list', 'Manufacturing equipment / machinery list'],
  ['technical_qc_instruments', 'Quality control and testing instrument list'],
];
export const PRODUCT_DOCS = [
  ['technical_datasheet', 'Datasheet / catalogue with electrical ratings and operating principle'],
  ['technical_photos', 'Product photographs and nameplate / marking artwork'],
  ['technical_manual', 'Installation, operating and maintenance instructions'],
];
export const RECOMMENDED = [
  ['technical_iecex_qar', 'Valid IECEx Quality Assessment Report'],
  ['technical_iso9001', 'ISO 9001 or other quality-system certificate, and customer references'],
  ['technical_end_use', 'Purchase order / enquiry or intended end-use evidence (if requested by PESO)'],
  ['technical_declarations', 'Non-installation or other portal declarations (if requested by PESO)'],
];

// PESO flameproof guidelines (effective 1 May 2024): at most 5 equipments with different test certificates in one online application
export const MAX_CERTIFICATES = 5;
export const MAX_CERTIFICATES_NOTE = `PESO allows a maximum of ${MAX_CERTIFICATES} different certificates in one application. Please create a separate form for the rest.`;

export const certNumbers = (formData) =>
  new Set((formData.equipment?.items || []).map(i => (i.certNo || '').trim().toUpperCase()).filter(Boolean));

// Advisory only: distinct certificate numbers entered on the Equipment Details tab vs the count the fee is based on
export const certCountMismatch = (formData) => {
  const certs = certNumbers(formData);
  const count = parseInt(formData.technical?.certificateCount) || 0;
  return certs.size && count && certs.size !== count ? { count, certs: certs.size } : null;
};

TechnicalFee.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.technical || {};
  const missing = missingDocs([...TECH_DOCS, ...PRODUCT_DOCS], getDocForField);
  if (!(parseInt(d.certificateCount) > 0)) missing.push('Number of certificates applied for');
  else if (parseInt(d.certificateCount) > MAX_CERTIFICATES) missing.push(`Number of certificates applied for (maximum ${MAX_CERTIFICATES} per application)`);
  return missing;
};

export function SubmitCard({ onSubmit, submitting, blocked }) {
  return (
    <div className="card">
      <div className="p-6">
        <ParticleButton onClick={onSubmit} disabled={submitting || blocked}
          className="btn-primary bg-green-600 hover:bg-green-700 w-full py-3 text-base">
          {submitting ? 'Submitting...' : '✓ Submit PESO Application'}
        </ParticleButton>
        {blocked && <p className="text-xs text-gray-400 mt-2 text-center">Complete all required fields before submitting.</p>}
      </div>
    </div>
  );
}

export default function TechnicalFee({ formData, updateSection, isSubmitted, onSubmit, submitting, ...docProps }) {
  const data = formData.technical || {};
  const set = (key, val) => updateSection('technical', { ...data, [key]: val });
  const count = parseInt(data.certificateCount) || 0;
  const mismatch = certCountMismatch(formData);
  const missing = TechnicalFee.isComplete(formData, docProps.getDocForField);

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Technical</div>
        <div className="p-6 space-y-4">
          {TECH_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Product Documents</div>
        <div className="p-6 space-y-4">
          {PRODUCT_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Scrutiny Fee</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Number of certificates applied for" required hint={`Count each test certificate once, e.g. 1 IECEx CoC = 1. Maximum ${MAX_CERTIFICATES} per application.`}>
              <input type="number" min="1" max={MAX_CERTIFICATES} className="input" value={data.certificateCount || ''}
                onChange={e => set('certificateCount', e.target.value)} disabled={isSubmitted} />
            </Field>
            <Field label="Scrutiny fee payable" hint={`₹${FEE_PER_CERTIFICATE.toLocaleString('en-IN')} per certificate`}>
              <div className="input bg-gray-50 font-semibold">₹{(count * FEE_PER_CERTIFICATE).toLocaleString('en-IN')}</div>
            </Field>
          </div>
          {count > MAX_CERTIFICATES && !isSubmitted && (
            <div className="bg-red-50 border border-red-300 rounded px-4 py-3 text-xs text-red-700">{MAX_CERTIFICATES_NOTE}</div>
          )}
          {mismatch && (
            <div className="bg-yellow-50 border border-yellow-300 rounded px-4 py-3 text-xs text-yellow-800">
              ⚠ You entered {mismatch.count} certificate{mismatch.count > 1 ? 's' : ''}, but the Equipment Details tab lists {mismatch.certs} different certificate number{mismatch.certs > 1 ? 's' : ''}.
              The fee is ₹{FEE_PER_CERTIFICATE.toLocaleString('en-IN')} per certificate, so please check the count.
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Supporting Documents (optional)</div>
        <div className="p-6 space-y-4">
          {RECOMMENDED.map(doc => <PesoDoc key={doc[0]} doc={doc} {...docProps} />)}
        </div>
      </div>

      {!isSubmitted && <SubmitCard onSubmit={onSubmit} submitting={submitting} blocked={missing.length > 0} />}
    </div>
  );
}
