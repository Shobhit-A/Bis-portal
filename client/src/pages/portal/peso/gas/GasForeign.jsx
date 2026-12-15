import { Field } from '../../../../components/FormField';
import { PesoDoc, missingDocs } from '../PesoDoc';
import { FOREIGN_DOCS } from './gas';
import { sectionFields, missingFields, Warning } from './fields';

const REQUIRED = [
  ['importerName', 'Indian Importer Name'],
  ['importerAddress', 'Indian Importer Address'],
  ['importerEmail', 'Indian Importer Email'],
  ['importerPhone', 'Indian Importer Phone'],
  ['yearsExperience', 'Years of manufacturing experience'],
];

GasForeign.isComplete = (formData, getDocForField = () => null) =>
  [...missingFields(formData.foreign || {}, REQUIRED), ...missingDocs(FOREIGN_DOCS, getDocForField)];

export default function GasForeign({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, d } = sectionFields('foreign', { formData, updateSection, isSubmitted });
  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Indian Importer / Distributor</div>
        <div className="p-6 space-y-4">
          <Field label={REQUIRED[0][1]} required><input {...d('importerName')} /></Field>
          <Field label={REQUIRED[1][1]} required><textarea rows={2} {...d('importerAddress')} /></Field>
          <div className="form-row">
            <Field label={REQUIRED[2][1]} required><input type="email" {...d('importerEmail')} /></Field>
            <Field label={REQUIRED[3][1]} required><input {...d('importerPhone')} /></Field>
          </div>
          <PesoDoc doc={FOREIGN_DOCS[0]} required {...docProps} />
        </div>
      </div>
      <div className="card">
        <div className="section-header">Manufacturer Track Record</div>
        <div className="p-6 space-y-4">
          <Field label={REQUIRED[4][1]} required><input type="number" min="0" {...d('yearsExperience')} /></Field>
          {data.yearsExperience && Number(data.yearsExperience) < 10 && (
            <Warning>PESO looks for at least 10 years of manufacturing experience from foreign manufacturers. Please check with us before continuing.</Warning>
          )}
          {FOREIGN_DOCS.slice(1).map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
        </div>
      </div>
    </div>
  );
}
