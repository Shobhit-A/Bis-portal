import { Field, FileUpload, DOC_OR_SHEET } from '../../../components/FormField';

// [fieldKey, label] pairs; fieldKey must start with the tab's key so the admin view groups it under that tab
export function missingDocs(docs, getDocForField) {
  return docs.filter(([key]) => !getDocForField(key)).map(([, label]) => `${label} (upload)`);
}

export function PesoDoc({ doc: [fieldKey, label], hint, required, getDocForField, onDocUploaded, onDocRemoved }) {
  return (
    <Field label={label} hint={hint} required={required}>
      <FileUpload {...DOC_OR_SHEET} maxSizeMB={20} fieldKey={fieldKey} fieldLabel={label}
        existingDoc={getDocForField(fieldKey)} onUploaded={onDocUploaded} onRemoved={onDocRemoved} />
    </Field>
  );
}
