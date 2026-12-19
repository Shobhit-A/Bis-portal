import { useEffect, useState } from 'react';
import { Field, FileUpload, MultiFileUpload, DOC_OR_SHEET } from '../../../components/FormField';
import { COUNTRIES } from '../tabs/OrganizationProfile';
import { INDIAN_STATES } from '../crs/AirSignatory';

// Take the {...d(key)} props of a text input. A value saved before these were dropdowns stays listed.
function ListSelect({ list, placeholder, ...props }) {
  return (
    <select {...props}>
      <option value="">{placeholder}</option>
      {[...new Set([props.value, ...list].filter(Boolean))].map(c => <option key={c}>{c}</option>)}
    </select>
  );
}
export const CountrySelect = (props) => <ListSelect list={COUNTRIES} placeholder="Select country" {...props} />;
export const StateSelect = (props) => <ListSelect list={INDIAN_STATES} placeholder="Select state" {...props} />;

// District / tahsil / city suggestions from the Government's Local Government Directory (lgdirectory.gov.in,
// via the daily copy at ramseraph.github.io/opendata/lgd, Dec 2026). A dropdown with an "Other" choice, so a place
// missing from the list can still be typed. Loaded once, only when an address block is shown.
let placesPromise;
const loadPlaces = () => (placesPromise ||= fetch('/data/india-places.json').then(r => r.json()).catch(() => ({})));

export function PlaceInput({ kind, state, district, ...props }) {
  const [places, setPlaces] = useState(null);
  const [typing, setTyping] = useState(false);
  useEffect(() => { loadPlaces().then(setPlaces); }, []);
  // A state typed before the dropdown existed ("NEW DELHI", "Tamilnadu") still finds its list
  const norm = (v) => (v || '').toLowerCase().replace(/&/g, 'and').replace(/\bnct of\b|\bnew\b|[^a-z]/g, '');
  const s = places && (places[state] || places[Object.keys(places).find(k => norm(k) === norm(state))]);
  const list = !s ? [] : kind === 'district' ? Object.keys(s.d)
    : kind === 'city' ? s.c
    : district ? (s.d[district] || []) : [...new Set(Object.values(s.d).flat())].sort();
  const value = props.value || '';
  const set = (v) => props.onChange({ target: { value: v } });
  // A real dropdown; "Other" opens a text box for a place not on the list (or a value typed before)
  const other = typing || (value && !list.includes(value));
  if (!list.length) return <input {...props} placeholder={state ? '' : 'Select the state first'} />;
  return (
    <div className="space-y-2">
      <select className={props.className} disabled={props.disabled} value={other ? '__other' : value}
        onChange={e => { const v = e.target.value; setTyping(v === '__other'); set(v === '__other' ? '' : v); }}>
        <option value="">Select</option>
        {list.map(n => <option key={n} value={n}>{n}</option>)}
        <option value="__other">Other (type it)</option>
      </select>
      {other && <input {...props} placeholder="Type the name" autoFocus={typing && !value} />}
    </div>
  );
}

// [fieldKey, label] pairs; fieldKey must start with the tab's key so the admin view groups it under that tab
export function missingDocs(docs, getDocForField) {
  return docs.filter(([key]) => !getDocForField(key)).map(([, label]) => `${label} (upload)`);
}

// PESO's online gas modules take only small PDFs; pesoTabs.js passes pdfOnly as the size limit in MB (valves 5, Indian cylinders 1)
const PDF_ONLY = { accept: { 'application/pdf': ['.pdf'] }, acceptLabel: 'PDF only, A4 size' };

export function PesoDoc({ doc: [fieldKey, label], hint, required, pdfOnly, getDocForField, docsFor, onDocUploaded, onDocRemoved }) {
  const existing = getDocForField(fieldKey);
  // PESO's gas modules (pdfOnly) take one PDF per item, so only the other slots take several files
  if (!pdfOnly && docsFor) return (
    <Field label={label} hint={hint} required={required}>
      <MultiFileUpload {...DOC_OR_SHEET} maxSizeMB={20} fieldKey={fieldKey} fieldLabel={label} files={docsFor(fieldKey)}
        onUploaded={onDocUploaded} onRemoved={onDocRemoved} />
    </Field>
  );
  return (
    <Field label={label} hint={hint} required={required}>
      <FileUpload {...(pdfOnly ? { ...PDF_ONLY, maxSizeMB: pdfOnly } : { ...DOC_OR_SHEET, maxSizeMB: 20 })} fieldKey={fieldKey} fieldLabel={label}
        existingDoc={existing} onUploaded={onDocUploaded} onRemoved={onDocRemoved} />
      {!!pdfOnly && existing && !/\.pdf$/i.test(existing.fileName || '') && <p className="text-xs text-red-600 mt-1">PESO accepts only PDF files here. Please replace this file.</p>}
    </Field>
  );
}
