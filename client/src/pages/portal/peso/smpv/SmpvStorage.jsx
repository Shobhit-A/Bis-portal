import { TableSection } from '../../tabs/ManagementDetails';
import { Warning, sectionFields } from '../gas/fields';
import { gasCols, vesselCols, rows, isNumber, totalCapacity, isMajor, needsNoc } from './smpv';

const tableMissing = (formData, key, cols, title) => {
  const filled = rows(formData, key);
  if (!filled.length) return [`${title} (at least one row)`];
  const needed = cols.filter(c => c.label.endsWith('*')).map(c => c.key);
  const numeric = cols.filter(c => /MT|litres|kg\/cm²/.test(c.label)).map(c => c.key);
  return [
    ...(filled.some(r => needed.some(k => !String(r[k] ?? '').trim())) ? [`${title} (all * columns on every row)`] : []),
    ...(filled.some(r => numeric.some(k => r[k] && !isNumber(r[k]))) ? [`${title} (numbers only in the quantity, capacity and pressure columns)`] : []),
  ];
};

SmpvStorage.isComplete = (formData) => [
  ...tableMissing(formData, 'gases', gasCols(formData), 'Gases'),
  ...tableMissing(formData, 'vessels', vesselCols(formData), 'Vessels'),
];

// A pressure vessel is over 1,000 litres (rule 2(xxxvii)), except a permanently installed cryogenic one (rule 2(xiv))
const belowLimit = (formData) => {
  const vessels = rows(formData, 'vessels');
  return vessels.length > 0 && vessels.every(v => isNumber(v.capacity) && Number(v.capacity) <= 1000 && !/cryogenic/i.test(v.installation || ''));
};

export default function SmpvStorage({ formData, updateSection, isSubmitted }) {
  const { data, set } = sectionFields('smpvstore', { formData, updateSection, isSubmitted });
  const litres = totalCapacity(formData);
  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Gases</div>
        <div className="p-6 space-y-3">
          <TableSection rows={data.gases?.length ? data.gases : [{}]} setRows={r => set('gases', r)} cols={gasCols(formData)} isSubmitted={isSubmitted}
            note="One row per gas. Nature decides the safety distances and whether a District Authority NOC is needed." />
        </div>
      </div>
      <div className="card">
        <div className="section-header">Pressure Vessels</div>
        <div className="p-6 space-y-3">
          <div className="overflow-x-auto">
            <div className="min-w-[1200px]">
              <TableSection rows={data.vessels?.length ? data.vessels : [{}]} setRows={r => set('vessels', r)} cols={vesselCols(formData)} isSubmitted={isSubmitted}
                note="Every vessel at the premises, including ones already licensed." />
            </div>
          </div>
          <p className="text-xs text-gray-500">Total water capacity{formData.application?.smpvType === 'prior' ? '' : ' (not counting vessels to be removed)'}: <b>{litres.toLocaleString('en-IN')} litres</b>. The licence fee is based on this.</p>
          {belowLimit(formData) && <Warning>The SMPV(U) Rules cover vessels above 1,000 litres (cryogenic vessels of any size). Smaller vessels may fall under the Gas Cylinders Rules instead. Please check with us before continuing.</Warning>}
          {isMajor(formData) && <p className="text-xs text-gray-700">This is a <b>major installation</b> (flammable or toxic gas over 50 MT, or a vessel over 100 m³): PESO needs a 500 m site plan and a HAZOP study.</p>}
          {needsNoc(formData) && <p className="text-xs text-gray-700">Flammable, toxic or corrosive gas: a <b>No Objection Certificate from the District Authority</b> (Police Commissioner or District Magistrate) is needed for the licence. It can take up to four months, so apply early.</p>}
        </div>
      </div>
    </div>
  );
}
