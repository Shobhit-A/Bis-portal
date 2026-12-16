import { Field } from '../../../../components/FormField';
import { TableSection } from '../../tabs/ManagementDetails';
import { PesoDoc, missingDocs } from '../PesoDoc';
import { DESIGN_DOCS, DESIGN_CERT, INSPECTION, isValve, isCylinderUnit, cylinderMissing, inspectionMissing } from './gas';
import CylinderDesign from './CylinderDesign';
import { sectionFields, missingFields, Warning } from './fields';

// Regulators: PESO's own screen is not known, so the columns follow what the guidelines say a design drawing must show;
// model, drawing no/date and pressure are our own.
const REGULATOR_COLS = [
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
// Valves: PESO's "Valve Design Drawing Details" screen (online valve module guide, Sep 2024), plus model and connections
const VALVE_COLS = [
  { key: 'model', label: 'Model *' },
  { key: 'standard', label: 'Specification / Code *', placeholder: 'e.g. IS 3224' },
  { key: 'material', label: 'Valve Body Material *' },
  { key: 'gas', label: 'Name of Gas *', placeholder: 'e.g. Oxygen' },
  { key: 'inlet', label: 'Inlet Connection / Thread *' },
  { key: 'outlet', label: 'Outlet Connection / Thread *' },
  { key: 'pressure', label: 'Max Working Pressure (kg/cm²) *' },
  { key: 'testPressure', label: 'Min Test Pressure (kg/cm²) *' },
  { key: 'reliefPressure', label: 'Relief Device Set Pressure (kg/cm²)' },
  { key: 'reliefTemperature', label: 'Thermal Relief Set Temperature' },
  { key: 'drawingNo', label: 'Drawing No *' },
  { key: 'revisionNo', label: 'Drawing Revision No *', placeholder: '0 if none' },
  { key: 'drawingDate', label: 'Drawing Date *', type: 'date' },
];
const designCols = (formData) => (isValve(formData) ? VALVE_COLS : REGULATOR_COLS);
// PESO reuses the first drawing's code, body material and agency for the whole valve application
const differs = (rows, key) => new Set(rows.map(r => (r[key] || '').trim().toUpperCase()).filter(Boolean)).size > 1;
const mixedRows = (formData, rows) => isValve(formData) && (differs(rows, 'standard') || differs(rows, 'material'));
const usedRows = (formData) => (formData.design?.items || []).filter(r => Object.values(r).some(Boolean));
const AGENCY = ['agency', 'Agency that endorsed the drawings'];
const asksAgency = (formData) => !isCylinderUnit(formData) || formData.design?.inspection === INSPECTION[1];

GasDesign.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.design || {};
  if (isCylinderUnit(formData)) return [...cylinderMissing(formData), ...inspectionMissing(d), ...(asksAgency(formData) ? missingFields(d, [AGENCY]) : []), ...missingDocs(DESIGN_DOCS, getDocForField)];
  const missing = [];
  const rows = usedRows(formData);
  const requiredCols = designCols(formData).filter(c => c.label.endsWith('*')).map(c => c.key);
  if (!rows.length) missing.push('Design Details (at least one model)');
  else if (rows.some(r => requiredCols.some(k => !r[k]))) missing.push('Design Details (all * columns on every row)');
  if (mixedRows(formData, rows)) missing.push('Design Details (same Specification / Code and Valve Body Material on every row)');
  return [...missing, ...missingFields(d, [AGENCY]), ...missingDocs(DESIGN_DOCS, getDocForField)];
};

export default function GasDesign({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, set, d } = sectionFields('design', { formData, updateSection, isSubmitted });
  return (
    <div className="space-y-6">
      {isCylinderUnit(formData) ? <CylinderDesign formData={formData} updateSection={updateSection} isSubmitted={isSubmitted} {...docProps} /> : <div className="card">
        <div className="section-header">Design Details</div>
        <div className="p-6 space-y-3">
          <div className="overflow-x-auto">
            <div className={isValve(formData) ? 'min-w-[1500px]' : ''}>
              <TableSection rows={data.items?.length ? data.items : [{}]} setRows={rows => set('items', rows)} cols={designCols(formData)} isSubmitted={isSubmitted}
                note="One row per model, exactly as shown on the design drawing." />
            </div>
          </div>
          {isValve(formData) && <p className="text-xs text-gray-500">PESO allows one specification / code, one body material and one inspection agency per valve application. Use a separate form for any other.</p>}
          {mixedRows(formData, usedRows(formData)) && <Warning>These rows have different codes or body materials. Keep one here and start a separate form for the others.</Warning>}
        </div>
      </div>}
      <div className="card">
        <div className="section-header">Drawings & Calculations</div>
        <div className="p-6 space-y-4">
          {asksAgency(formData) && <Field label={AGENCY[1]} required hint="BIS or an internationally accredited third-party inspection agency"><input {...d('agency')} /></Field>}
          {DESIGN_DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
          <PesoDoc doc={DESIGN_CERT} hint="Upload if already issued. It may only be available after the prototype is tested." {...docProps} />
        </div>
      </div>
    </div>
  );
}
