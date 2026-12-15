import { Field } from '../../../../components/FormField';
import { PesoDoc, missingDocs } from '../PesoDoc';
import { FIRM_TYPES, siteDocs } from './gas';
import { sectionFields, missingFields } from './fields';

const REQUIRED = [['firmType', 'Business Type'], ['occupierName', 'Occupier Name']];

GasSiteDocs.isComplete = (formData, getDocForField = () => null) =>
  [...missingFields(formData.sitedocs || {}, REQUIRED), ...missingDocs(siteDocs(formData), getDocForField)];

export default function GasSiteDocs({ formData, updateSection, isSubmitted, ...docProps }) {
  const { d, radios } = sectionFields('sitedocs', { formData, updateSection, isSubmitted });
  return (
    <div className="card">
      <div className="section-header">Site & Company Documents</div>
      <div className="p-6 space-y-4">
        <Field label="Business Type" required>{radios('firmType', FIRM_TYPES)}</Field>
        <Field label="Occupier Name" required hint="Person nominated as occupier of the manufacturing premises"><input {...d('occupierName')} /></Field>
        {siteDocs(formData).map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
      </div>
    </div>
  );
}
