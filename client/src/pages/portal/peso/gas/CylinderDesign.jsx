import { Field } from '../../../../components/FormField';
import { PesoDoc } from '../PesoDoc';
import { CYLINDER_FIELDS, cylinderRequired, CYLINDER_LOGOS, INSPECTION } from './gas';
import { sectionFields } from './fields';

// One card per design: PESO's "Drawing Details" screen has too many fields for a table row
export default function CylinderDesign({ formData, updateSection, isSubmitted, ...docProps }) {
  const { data, set, d, radios } = sectionFields('design', { formData, updateSection, isSubmitted });
  const blank = Object.fromEntries(CYLINDER_FIELDS.map(f => [f.key, '']));
  const rows = data.cylinders?.length ? data.cylinders : [blank];
  const update = (i, key, val) => set('cylinders', rows.map((r, n) => (n === i ? { ...r, [key]: val } : r)));

  return (
    <>
      {rows.map((row, i) => (
        <div className="card" key={i}>
          <div className="section-header flex items-center justify-between">
            <span>Cylinder Design {i + 1}{row.drawingNo ? ` — ${row.drawingNo}` : ''}</span>
            {!isSubmitted && rows.length > 1 && (
              <button type="button" className="text-xs underline" onClick={() => set('cylinders', rows.filter((_, n) => n !== i))}>Remove</button>
            )}
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {CYLINDER_FIELDS.map(f => {
              const props = { className: 'input', disabled: isSubmitted, value: row[f.key] || '', onChange: e => update(i, f.key, e.target.value) };
              return (
                <Field key={f.key} label={f.label} required={cylinderRequired(f, row)} hint={f.hint}>
                  {f.options ? (
                    <select {...props}><option value="">Select</option>{f.options.map(o => <option key={o}>{o}</option>)}</select>
                  ) : <input type={f.type || 'text'} {...(f.type === 'number' ? { min: 0, step: 'any' } : {})} {...props} />}
                </Field>
              );
            })}
          </div>
        </div>
      ))}
      {!isSubmitted && <button type="button" className="btn-secondary text-xs" onClick={() => set('cylinders', [...rows, blank])}>+ Add another design</button>}

      <div className="card">
        <div className="section-header">Inspection</div>
        <div className="p-6 space-y-4">
          <Field label="Who inspects the cylinders?" required hint="PESO takes either BIS details or third-party agency details, not both">{radios('inspection', INSPECTION)}</Field>
          {data.inspection === 'BIS marking scheme' && (
            <div className="form-row">
              <Field label="BIS License No" required><input {...d('bisLicenceNo')} /></Field>
              <Field label="BIS Name" required hint="BIS office that issued the licence"><input {...d('bisName')} /></Field>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="section-header">Logos (optional)</div>
        <div className="p-6 space-y-4">
          {CYLINDER_LOGOS.map(doc => <PesoDoc key={doc[0]} doc={doc} hint="JPG up to 100 KB is best for PESO. If designs use different logos, put them in one PDF." {...docProps} pdfOnly={0} />)}
        </div>
      </div>
    </>
  );
}
