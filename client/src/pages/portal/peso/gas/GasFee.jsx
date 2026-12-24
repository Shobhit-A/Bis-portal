import { Field } from '../../../../components/FormField';
import { SubmitCard } from '../TechnicalFee';
import { sectionFields } from './fields';
import { gasFee, isForeign, isReval } from './gas';

export default function GasFee({ formData, isSubmitted, onSubmit, submitting, updateSection }) {
  const { d } = sectionFields('gasfee', { formData, updateSection, isSubmitted });
  const { gasType } = formData.application || {};
  const basis = gasType && [
    gasType,
    isForeign(formData) ? 'Foreign manufacturer' : 'Indian manufacturer',
    isReval(formData) && `${formData.revalidation?.years || '?'} year(s)`,
  ].filter(Boolean).join(' — ');

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">PESO Fee</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Fee for"><div className="input bg-gray-50">{basis || '—'}</div></Field>
            <Field label="Estimated fee" hint="From Schedule V of the Gas Cylinders Rules, 2016. Please pay only after we confirm the amount.">
              <div className="input bg-gray-50 font-semibold">₹{gasFee(formData).toLocaleString('en-IN')}</div>
            </Field>
          </div>
          <Field label="Remarks" hint="Anything else PESO should know"><textarea rows={2} {...d('remarks')} /></Field>
        </div>
      </div>
      {/* Anything missing on an earlier tab is reported by PortalLayout when Submit is pressed */}
      {!isSubmitted && <SubmitCard onSubmit={onSubmit} submitting={submitting} blocked={false} />}
    </div>
  );
}
