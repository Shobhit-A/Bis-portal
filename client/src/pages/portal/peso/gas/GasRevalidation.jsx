import { Field } from '../../../../components/FormField';
import { PesoDoc, missingDocs } from '../PesoDoc';
import { REVAL_DOCS, validYears, expiryStatus } from './gas';
import { sectionFields, Warning } from './fields';

GasRevalidation.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.revalidation || {};
  return [
    ...(d.expiry ? [] : ['Approval Expiry Date']),
    ...(validYears(d.years) ? [] : ['Extension Required (1 to 10 years)']),
    ...missingDocs(REVAL_DOCS, getDocForField),
  ];
};

export default function GasRevalidation({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, d } = sectionFields('revalidation', { formData, updateSection, isSubmitted });
  const status = expiryStatus(data.expiry);
  return (
    <div className="card">
      <div className="section-header">Revalidation (Rule 55)</div>
      <div className="p-6 space-y-4">
        <div className="form-row">
          <Field label="Approval Expiry Date" required><input type="date" {...d('expiry')} /></Field>
          <Field label="Extension Required (years)" required hint="Maximum 10 years"><input type="number" min="1" max="10" {...d('years')} /></Field>
        </div>
        {status === 'late' && <Warning>This approval has expired. PESO accepts a late application within one year of expiry, with a late fee.</Warning>}
        {status === 'lapsed' && <Warning>This approval expired more than a year ago. PESO does not extend it after that, so a new approval may be needed. Please check with us.</Warning>}
        {REVAL_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
      </div>
    </div>
  );
}
