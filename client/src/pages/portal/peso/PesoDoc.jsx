import { Field, FileUpload, DOC_OR_SHEET } from '../../../components/FormField';

// [fieldKey, label] pairs; fieldKey must start with the tab's key so the admin view groups it under that tab
export function missingDocs(docs, getDocForField) {
  return docs.filter(([key]) => !getDocForField(key)).map(([, label]) => `${label} (upload)`);
}

// PESO's online valve module takes only A4 PDFs under 5 MB; pesoTabs.js passes pdfOnly for valve applications
const PDF_ONLY = { accept: { 'application/pdf': ['.pdf'] }, acceptLabel: 'PDF only, A4 size', maxSizeMB: 5 };

export function PesoDoc({ doc: [fieldKey, label], hint, required, pdfOnly, getDocForField, onDocUploaded, onDocRemoved }) {
  const existing = getDocForField(fieldKey);
  return (
    <Field label={label} hint={hint} required={required}>
      <FileUpload {...(pdfOnly ? PDF_ONLY : { ...DOC_OR_SHEET, maxSizeMB: 20 })} fieldKey={fieldKey} fieldLabel={label}
        existingDoc={existing} onUploaded={onDocUploaded} onRemoved={onDocRemoved} />
      {pdfOnly && existing && !/\.pdf$/i.test(existing.fileName || '') && <p className="text-xs text-red-600 mt-1">PESO accepts only PDF files here. Please replace this file.</p>}
    </Field>
  );
}
