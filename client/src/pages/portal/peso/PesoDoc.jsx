import { Field, FileUpload, DOC_OR_SHEET } from '../../../components/FormField';
import { COUNTRIES } from '../tabs/OrganizationProfile';

// Takes the {...d(key)} props of a text input. A value saved before this was a dropdown stays listed.
export function CountrySelect(props) {
  return (
    <select {...props}>
      <option value="">Select country</option>
      {[...new Set([props.value, ...COUNTRIES].filter(Boolean))].map(c => <option key={c}>{c}</option>)}
    </select>
  );
}

// [fieldKey, label] pairs; fieldKey must start with the tab's key so the admin view groups it under that tab
export function missingDocs(docs, getDocForField) {
  return docs.filter(([key]) => !getDocForField(key)).map(([, label]) => `${label} (upload)`);
}

// PESO's online gas modules take only small PDFs; pesoTabs.js passes pdfOnly as the size limit in MB (valves 5, Indian cylinders 1)
const PDF_ONLY = { accept: { 'application/pdf': ['.pdf'] }, acceptLabel: 'PDF only, A4 size' };

export function PesoDoc({ doc: [fieldKey, label], hint, required, pdfOnly, getDocForField, onDocUploaded, onDocRemoved }) {
  const existing = getDocForField(fieldKey);
  return (
    <Field label={label} hint={hint} required={required}>
      <FileUpload {...(pdfOnly ? { ...PDF_ONLY, maxSizeMB: pdfOnly } : { ...DOC_OR_SHEET, maxSizeMB: 20 })} fieldKey={fieldKey} fieldLabel={label}
        existingDoc={existing} onUploaded={onDocUploaded} onRemoved={onDocRemoved} />
      {!!pdfOnly && existing && !/\.pdf$/i.test(existing.fileName || '') && <p className="text-xs text-red-600 mt-1">PESO accepts only PDF files here. Please replace this file.</p>}
    </Field>
  );
}
