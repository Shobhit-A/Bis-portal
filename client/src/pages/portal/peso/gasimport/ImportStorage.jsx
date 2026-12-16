import { Field } from '../../../../components/FormField';
import { PesoDoc, missingDocs } from '../PesoDoc';
import { sectionFields, missingFields, Warning } from '../gas/fields';
import { expiryStatus } from '../gas/gas';
import { STORAGE_LICENCE, SAFETY_DOCS, needsStorageLicence, isFilled, isCylinder } from './gasImport';

const ADDRESS = ['storageAddress', 'Storage Address'];
const HAS_LICENCE = ['hasLicence', 'Do you have a PESO storage licence?'];
const LICENCE = [
  ['licenceNo', 'Storage Licence No'],
  ['licenceDate', 'Storage Licence Date'],
  ['licenceExpiry', 'Storage Licence Valid Until'],
  ['licenceCapacity', 'Storage Capacity'],
];

ImportStorage.isComplete = (formData, getDocForField = () => null) => {
  const licence = needsStorageLicence(formData);
  return [
    ...missingFields(formData.importstore || {}, [ADDRESS, ...(isFilled(formData) ? [HAS_LICENCE] : []), ...(licence ? LICENCE : [])]),
    ...missingDocs([...(licence ? [STORAGE_LICENCE] : []), ...(isCylinder(formData) ? SAFETY_DOCS : [])], getDocForField),
  ];
};

export default function ImportStorage({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, d, radios } = sectionFields('importstore', { formData, updateSection, isSubmitted });
  const filled = isFilled(formData);
  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Storage</div>
        <div className="p-6 space-y-4">
          <Field label={ADDRESS[1]} required hint="Where the imported goods will be kept"><textarea rows={2} {...d('storageAddress')} /></Field>
          {filled
            ? <Field label={HAS_LICENCE[1]} required hint="Form F, or Form E & F">{radios('hasLicence', ['Yes', 'No'])}</Field>
            : <p className="text-xs text-gray-500">PESO does not ask for a storage licence for empty cylinders, valves or regulators.</p>}
          {filled && data.hasLicence === 'No' && <Warning>PESO needs a storage licence for filled cylinders, unless the quantity is small enough to be exempt under Rule 44. Please check with us before continuing.</Warning>}
          {needsStorageLicence(formData) && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              <div className="form-row">
                <Field label={LICENCE[0][1]} required><input {...d('licenceNo')} /></Field>
                <Field label={LICENCE[1][1]} required><input type="date" {...d('licenceDate')} /></Field>
              </div>
              <div className="form-row">
                <Field label={LICENCE[2][1]} required><input type="date" {...d('licenceExpiry')} /></Field>
                <Field label={LICENCE[3][1]} required hint="As written on the licence"><input {...d('licenceCapacity')} /></Field>
              </div>
              {expiryStatus(data.licenceExpiry) && <Warning>This storage licence has expired. Please check with us before continuing.</Warning>}
              <PesoDoc doc={STORAGE_LICENCE} required {...docProps} />
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="section-header">Handling & Safety</div>
        <div className="p-6 space-y-4">
          {!isCylinder(formData) && <p className="text-xs text-gray-500">Optional for valves and regulators.</p>}
          {SAFETY_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required={isCylinder(formData)} {...docProps} />)}
        </div>
      </div>
    </div>
  );
}
