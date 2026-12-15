import { Field } from '../../../../components/FormField';
import { TableSection } from '../../tabs/ManagementDetails';
import { PesoDoc, missingDocs } from '../PesoDoc';
import { DESIGN_DOCS, DESIGN_CERT } from './gas';
import { sectionFields, missingFields } from './fields';

// Stands in for PESO's "Valve Design Drawing" window, which we have not seen (its + button did nothing before saving).
// Columns follow what the guidelines say a design drawing must show; model, drawing no/date and pressure are our own.
const COLS = [
  { key: 'model', label: 'Model *' },
  { key: 'standard', label: 'Manufacturing Code *', placeholder: 'e.g. IS 3224' },
  { key: 'gas', label: 'Gas Service *', placeholder: 'e.g. Oxygen' },
  { key: 'inlet', label: 'Inlet Connection / Thread *' },
  { key: 'outlet', label: 'Outlet Connection / Thread *' },
  { key: 'pressure', label: 'Working Pressure' },
  { key: 'material', label: 'Raw Material *' },
  { key: 'drawingNo', label: 'Drawing No *' },
  { key: 'drawingDate', label: 'Drawing Date', type: 'date' },
];
const REQUIRED_COLS = COLS.filter(c => c.label.endsWith('*')).map(c => c.key);
const AGENCY = ['agency', 'Agency that endorsed the drawings'];

GasDesign.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.design || {};
  const missing = [];
  const rows = (d.items || []).filter(r => Object.values(r).some(Boolean));
  if (!rows.length) missing.push('Design Details (at least one model)');
  else if (rows.some(r => REQUIRED_COLS.some(k => !r[k]))) missing.push('Design Details (all * columns on every row)');
  return [...missing, ...missingFields(d, [AGENCY]), ...missingDocs(DESIGN_DOCS, getDocForField)];
};

export default function GasDesign({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, set, d } = sectionFields('design', { formData, updateSection, isSubmitted });
  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Design Details</div>
        <div className="p-6">
          <TableSection rows={data.items?.length ? data.items : [{}]} setRows={rows => set('items', rows)} cols={COLS} isSubmitted={isSubmitted}
            note="One row per model, exactly as shown on the design drawing." />
        </div>
      </div>
      <div className="card">
        <div className="section-header">Drawings & Calculations</div>
        <div className="p-6 space-y-4">
          <Field label={AGENCY[1]} required hint="BIS or an internationally accredited third-party inspection agency"><input {...d('agency')} /></Field>
          {DESIGN_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
          <PesoDoc doc={DESIGN_CERT} hint="Upload if already issued. It may only be available after the prototype is tested." {...docProps} />
        </div>
      </div>
    </div>
  );
}
