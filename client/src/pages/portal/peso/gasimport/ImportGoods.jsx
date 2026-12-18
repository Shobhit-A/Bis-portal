import { Field } from '../../../../components/FormField';
import { TableSection } from '../../tabs/ManagementDetails';
import { PesoDoc, missingDocs, CountrySelect } from '../PesoDoc';
import { sectionFields, missingFields, Warning } from '../gas/fields';
import { expiryStatus } from '../gas/gas';
import { goodsCols, goodsDocs, GOODS_OPTIONAL, filledRows, totalQuantity, isFilled, isWhole } from './gasImport';

const REQUIRED = [
  ['manufacturerName', 'Manufacturer Name'],
  ['manufacturerCountry', 'Manufacturer Country'],
  ['manufacturerAddress', 'Manufacturer Address'],
];
// Empty cylinders, valves and regulators may only come from a maker PESO has approved, through its Indian distributor
const APPROVED = [
  ['approvalNo', "Manufacturer's PESO Approval No"],
  ['isDistributor', "Are you the manufacturer's Indian distributor on PESO's record?"],
];

ImportGoods.isComplete = (formData, getDocForField = () => null) => {
  const d = formData.importgoods || {};
  const missing = missingFields(d, [...REQUIRED, ...(isFilled(formData) ? [] : APPROVED)]);
  const rows = filledRows(formData);
  const requiredCols = goodsCols(formData).filter(c => c.label.endsWith('*')).map(c => c.key);
  if (!rows.length) missing.push('Goods to Import (at least one row)');
  else {
    if (rows.some(r => requiredCols.some(k => !r[k]))) missing.push('Goods to Import (all * columns on every row)');
    if (rows.some(r => r.quantity && !isWhole(r.quantity))) missing.push('Goods to Import (quantity must be a whole number)');
    if (isFilled(formData) && rows.some(r => !r.pressure && !r.ratio)) missing.push('Goods to Import (filling pressure or filling ratio on every row)');
  }
  return [...missing, ...missingDocs(goodsDocs(formData), getDocForField)];
};

export default function ImportGoods({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, set, d, radios } = sectionFields('importgoods', { formData, updateSection, isSubmitted });
  const filled = isFilled(formData);
  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Foreign Manufacturer</div>
        <div className="p-6 space-y-4">
          <div className="form-row">
            <Field label="Manufacturer Name" required><input {...d('manufacturerName')} /></Field>
            <Field label="Manufacturer Country" required><CountrySelect {...d('manufacturerCountry')} /></Field>
          </div>
          <Field label="Manufacturer Address" required><textarea rows={2} {...d('manufacturerAddress')} /></Field>
          <div className="form-row">
            <Field label={APPROVED[0][1]} required={!filled} hint={filled ? 'If the manufacturer has one' : undefined}><input {...d('approvalNo')} /></Field>
            <Field label="Approval Valid Until"><input type="date" {...d('approvalExpiry')} /></Field>
          </div>
          {expiryStatus(data.approvalExpiry) && <Warning>This PESO approval has expired. Please check with us before continuing.</Warning>}
          {!filled && (
            <>
              <Field label={APPROVED[1][1]} required>{radios('isDistributor', ['Yes', 'No'])}</Field>
              {data.isDistributor === 'No' && <Warning>PESO lets only the distributor named by the manufacturer import these goods. Valves for cylinders you make in India for export are an exception. Please check with us before continuing.</Warning>}
            </>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Goods to Import</div>
        <div className="p-6 space-y-3">
          <div className="overflow-x-auto">
            <div className="min-w-[900px]">
              <TableSection rows={data.items?.length ? data.items : [{}]} setRows={rows => set('items', rows)} cols={goodsCols(formData)} isSubmitted={isSubmitted}
                note={filled ? 'One row per type and gas. Give the filling pressure for permanent gases and dissolved acetylene, or the filling ratio for liquefiable gases.' : 'One row per type.'} />
            </div>
          </div>
          <p className="text-sm text-gray-700">Total quantity: <strong>{totalQuantity(formData).toLocaleString('en-IN')}</strong></p>
        </div>
      </div>

      <div className="card">
        <div className="section-header">Documents</div>
        <div className="p-6 space-y-4">
          {goodsDocs(formData).map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
          <p className="text-xs text-gray-500">Upload these too if you have them:</p>
          {GOODS_OPTIONAL.map(doc => <PesoDoc key={doc[0]} doc={doc} {...docProps} />)}
        </div>
      </div>
    </div>
  );
}
