import { Field } from '../../../components/FormField';
import { ParticleButton } from '../../../components/ParticleButton';
import { PesoDoc, missingDocs } from './PesoDoc';

const FEE_PER_CERTIFICATE = 2000;
// PESO SOP lists these as one item; split so clients can upload their existing separate files
const TECH_DOCS = [
  ['technical_manpower', 'Technical manpower deployed for manufacturing'],
  ['technical_equipment_list', 'List of manufacturing equipment'],
  ['technical_qc_instruments', 'Quality control instruments'],
];
const RECOMMENDED = [
  ['technical_iecex_qar', 'Valid IECEx Quality Assessment Report'],
  ['technical_datasheet', 'Datasheet / brochure with models and Ex marking'],
];
const RECEIPT = ['technical_fee_receipt', 'Scrutiny fee payment receipt'];

TechnicalFee.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.technical || {};
  const missing = missingDocs(TECH_DOCS, getDocForField);
  if (!(parseInt(d.certificateCount) > 0)) missing.push('Number of certificates applied for');
  return missing;
};

export default function TechnicalFee({ formData, updateSection, isSubmitted, onSubmit, submitting, ...docProps }) {
  const data = formData.technical || {};
  const set = (key, val) => updateSection('technical', { ...data, [key]: val });
  const count = parseInt(data.certificateCount) || 0;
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
        <div className="section-header">Scrutiny Fee</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Number of certificates applied for" required>
              <input type="number" min="1" className="input" value={data.certificateCount || ''}
                onChange={e => set('certificateCount', e.target.value)} disabled={isSubmitted} />
            </Field>
            <Field label="Scrutiny fee payable" hint={`₹${FEE_PER_CERTIFICATE.toLocaleString('en-IN')} per certificate`}>
              <div className="input bg-gray-50 font-semibold">₹{(count * FEE_PER_CERTIFICATE).toLocaleString('en-IN')}</div>
            </Field>
          </div>
          <PesoDoc doc={RECEIPT} hint="Upload once paid" {...docProps} />
        </div>
      </div>

      <div className="card">
        <div className="section-header">Recommended Attachments</div>
        <div className="p-6 space-y-4">
          {RECOMMENDED.map(doc => <PesoDoc key={doc[0]} doc={doc} {...docProps} />)}
        </div>
      </div>

      {!isSubmitted && (
        <div className="card">
          <div className="p-6">
            <ParticleButton onClick={onSubmit} disabled={submitting || missing.length > 0}
              className="btn-primary bg-green-600 hover:bg-green-700 w-full py-3 text-base">
              {submitting ? 'Submitting...' : '✓ Submit PESO Application'}
            </ParticleButton>
            {missing.length > 0 && (
              <p className="text-xs text-gray-400 mt-2 text-center">Complete all required fields before submitting.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
