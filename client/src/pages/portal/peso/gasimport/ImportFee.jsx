import { Field } from '../../../../components/FormField';
import { PesoDoc } from '../PesoDoc';
import { SubmitCard } from '../TechnicalFee';
import { sectionFields } from '../gas/fields';
import { importFee, isAmendment, isCylinder, totalQuantity, RECEIPT } from './gasImport';

export default function ImportFee({ formData, isSubmitted, onSubmit, submitting, updateSection, ...docProps }) {
  const { d } = sectionFields('importfee', { formData, updateSection, isSubmitted });
  const { importProduct } = formData.application || {};
  const basis = importProduct && [
    importProduct,
    isAmendment(formData) ? 'Amendment' : 'New licence',
    isCylinder(formData) && `${totalQuantity(formData).toLocaleString('en-IN')} nos.`,
  ].filter(Boolean).join(' — ');

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">PESO Fee</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Fee for"><div className="input bg-gray-50">{basis || '—'}</div></Field>
            <Field label="Estimated fee" hint="From Schedule V of the Gas Cylinders Rules, 2016. Please pay only after we confirm the amount.">
              <div className="input bg-gray-50 font-semibold">₹{importFee(formData).toLocaleString('en-IN')}</div>
            </Field>
          </div>
          <PesoDoc doc={RECEIPT} hint="Upload once paid" {...docProps} />
          <Field label="Remarks" hint="Anything else PESO should know"><textarea rows={2} {...d('remarks')} /></Field>
        </div>
      </div>
      {/* Anything missing on an earlier tab is reported by PortalLayout when Submit is pressed */}
      {!isSubmitted && <SubmitCard onSubmit={onSubmit} submitting={submitting} blocked={false} />}
    </div>
  );
}
