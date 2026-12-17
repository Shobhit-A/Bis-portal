import { Field } from '../../../../components/FormField';
import { PesoDoc } from '../PesoDoc';
import { SubmitCard } from '../TechnicalFee';
import { sectionFields, Warning } from '../gas/fields';
import { TYPES, smpvFee, totalCapacity, capacityFee, validYears, lateness, isRenewal, RECEIPT } from './smpv';

// Grant and renewal are charged per year of licence; the other transactions have a flat fee
const perYear = (formData) => ['grant', 'renewal'].includes(formData.application?.smpvType);

SmpvFee.isComplete = (formData) => {
  if (!perYear(formData)) return [];
  const f = formData.smpvfee || {};
  const missing = validYears(f.years) ? [] : ['Licence Period (1 to 5 years)'];
  if (isRenewal(formData) && lateness(formData.application?.licenceExpiry).lapsed) missing.push('Renewal (the licence expired more than a year ago, so a fresh licence is needed)');
  return missing;
};

export default function SmpvFee({ formData, isSubmitted, onSubmit, submitting, updateSection, ...docProps }) {
  const { d } = sectionFields('smpvfee', { formData, updateSection, isSubmitted });
  const type = formData.application?.smpvType;
  const litres = totalCapacity(formData);
  const late = isRenewal(formData) ? lateness(formData.application?.licenceExpiry) : {};
  const basis = type && [
    (TYPES.find(([k]) => k === type) || [])[1],
    perYear(formData) && `${litres.toLocaleString('en-IN')} litres, ₹${capacityFee(litres).toLocaleString('en-IN')} a year`,
  ].filter(Boolean).join(' — ');

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">PESO Fee</div>
        <div className="p-6 space-y-4">
          {perYear(formData) && (
            <Field label="Licence Period (years)" required hint="Up to 5 years. A licence runs to 30 September of its last year.">
              <input type="number" min="1" max="5" {...d('years')} />
            </Field>
          )}
          {late.lapsed && <Warning>This licence expired more than a year ago, so it cannot be renewed. A fresh licence is needed, with all documents and late fees for the whole period. Please contact us.</Warning>}
          {late.quarters > 0 && !late.lapsed && <Warning>This licence has expired, so PESO charges a late fee (rule 55). It is included below.</Warning>}
          <div className="form-row">
            <Field label="Fee for"><div className="input bg-gray-50">{basis || '—'}</div></Field>
            <Field label="Estimated fee" hint="From Schedule I of the SMPV(U) Rules, 2016. Please pay only after we confirm the amount.">
              <div className="input bg-gray-50 font-semibold">₹{smpvFee(formData).toLocaleString('en-IN')}</div>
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
