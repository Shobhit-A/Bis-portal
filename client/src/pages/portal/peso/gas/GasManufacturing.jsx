import { Field } from '../../../../components/FormField';
import { TableSection } from '../../tabs/ManagementDetails';
import { PesoDoc, missingDocs } from '../PesoDoc';
import { MFG_DOCS, MFG_EXTRA, ISO, isCylinderUnit, isForeign, isoNeeded, peopleCols, peopleMissing } from './gas';
import { sectionFields, missingFields } from './fields';

// Schedule III, columns 2 to 14
const PAST = [
  ['madeSince', 'Manufacturing since'],
  ['madeFor', 'Made for whom, and approximate numbers'],
  ['madeDetails', 'Details of the products manufactured'],
];
const DETAILS = [
  ['codes', 'Specifications / codes proposed for manufacture'],
  ['organisation', 'Organisation, with qualifications and experience of manufacturing staff'],
  ['inspectionStaff', 'Organisation of the inspection staff'],
  ['process', 'Manufacturing process, from raw material to finished product'],
  ['qualityChecks', 'Quality control checks at each stage'],
  ['testEquipment', 'Equipment for chemical analysis and mechanical tests'],
  ['gauges', 'Templates / gauges used for checking'],
  ['calibration', 'How test equipment accuracy is checked, and how often'],
  ['ndt', 'Non-destructive testing equipment (X-ray, ultrasonic, dye penetration, magnetic particle)'],
  ['machinery', 'List of manufacturing machinery'],
  ['inspectingAuthority', 'Name and address of the independent inspecting authority'],
  ['literature', 'Codes, specifications and technical literature available'],
];

// Cylinders use PESO's staff table in place of the two organisation boxes
const details = (formData) => DETAILS.filter(([k]) => !isCylinderUnit(formData) || !['organisation', 'inspectionStaff'].includes(k));
const asksIso = (formData) => !isCylinderUnit(formData) || isForeign(formData);

GasManufacturing.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.manufacturing || {};
  return [
    ...missingFields(d, [['madeBefore', 'Past manufacturing experience (Yes / No)'], ...(d.madeBefore === 'Yes' ? PAST : []), ...details(formData), ...(asksIso(formData) ? [['isoCertified', 'ISO certified (Yes / No)']] : [])]),
    ...(isCylinderUnit(formData) ? peopleMissing(formData) : []),
    ...missingDocs([...MFG_DOCS, ...(isoNeeded(formData) ? [ISO] : [])], getDocForField),
  ];
};

export default function GasManufacturing({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, set, d, radios } = sectionFields('manufacturing', { formData, updateSection, isSubmitted });
  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Past Experience</div>
        <div className="p-6 space-y-4">
          <Field label="Have you manufactured any pressure vessel, cylinder, container or valve before?" required>{radios('madeBefore', ['Yes', 'No'])}</Field>
          {data.madeBefore === 'Yes' && (
            <div className="space-y-4 pl-6 border-l-2 border-primary/20">
              <Field label={PAST[0][1]} required><input type="date" {...d('madeSince')} /></Field>
              {PAST.slice(1).map(([k, l]) => <Field key={k} label={l} required><textarea rows={2} {...d(k)} /></Field>)}
            </div>
          )}
        </div>
      </div>

      {isCylinderUnit(formData) && (
        <div className="card">
          <div className="section-header">Staff Details</div>
          <div className="p-6 overflow-x-auto">
            <div className="min-w-[1300px]">
              <TableSection rows={data.people?.length ? data.people : [{}]} setRows={rows => set('people', rows)} cols={peopleCols(formData)} isSubmitted={isSubmitted}
                note="One row per person working in the manufacture or inspection of the cylinders." />
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="section-header">Manufacturing Details (PESO Schedule III)</div>
        <div className="p-6 space-y-4">
          <p className="text-xs text-gray-500">If you already have these details in a document, upload it here and write "See attached file" in the boxes it covers. Write "Not applicable" where something does not apply.</p>
          <PesoDoc doc={MFG_EXTRA} {...docProps} />
          {details(formData).map(([k, l]) => <Field key={k} label={l} required><textarea rows={2} {...d(k)} /></Field>)}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Records & Certification</div>
        <div className="p-6 space-y-4">
          {MFG_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
          {asksIso(formData) && <Field label="Is the manufacturing unit ISO (or equivalent) certified?" required>{radios('isoCertified', ['Yes', 'No'])}</Field>}
          {isoNeeded(formData) && <PesoDoc doc={ISO} required {...docProps} />}
        </div>
      </div>
    </div>
  );
}
