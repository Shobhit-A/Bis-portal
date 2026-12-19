import { useCallback, useEffect, useState, createContext, useContext } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, CheckCircle } from 'lucide-react';
import api from '../lib/axios';
import toast from 'react-hot-toast';

// Provided by PortalLayout, consumed here so none of the 9 tab components
// need to thread submissionId through as a prop.
export const SubmissionIdContext = createContext(null);
export const SubmittedContext = createContext(false);

export function Field({ label, required, error, children, hint }) {
  return (
    <div>
      <label className="label">
        {label}{required && <span className="required"> *</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export function Select({ value, onChange, options, placeholder = 'Select...', className = '' }) {
  return (
    <select value={value || ''} onChange={e => onChange(e.target.value)} className={`input ${className}`}>
      <option value="">{placeholder}</option>
      {options.map(o => (
        <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
          {typeof o === 'string' ? o : o.label}
        </option>
      ))}
    </select>
  );
}

const DEFAULT_ACCEPT = { 'application/pdf': ['.pdf'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'] };
const DEFAULT_ACCEPT_LABEL = 'PDF, JPG, PNG';

// Lists, plans and reports are often spreadsheets or Word files — the server accepts these types too
export const DOC_OR_SHEET = {
  accept: {
    ...DEFAULT_ACCEPT,
    'application/vnd.ms-excel': ['.xls'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  },
  acceptLabel: 'PDF, JPG, PNG, Excel, Word',
};

export function FileUpload({ fieldKey, fieldLabel, existingDoc, onUploaded, onRemoved, accept = DEFAULT_ACCEPT, acceptLabel = DEFAULT_ACCEPT_LABEL, maxSizeMB = 5 }) {
  const submissionId = useContext(SubmissionIdContext);
  const isSubmitted = useContext(SubmittedContext);
  const [uploading, setUploading] = useState(false);
  const [doc, setDoc] = useState(existingDoc || null);
  // Tabs mount before the submission loads, so pick up existingDoc when it arrives
  useEffect(() => setDoc(existingDoc || null), [existingDoc?.id]);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fieldKey', fieldKey);
    formData.append('fieldLabel', fieldLabel);
    try {
      const res = await api.post(`/submissions/${submissionId}/documents`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setDoc(res.data);
      onUploaded?.(res.data);
      toast.success(`${file.name} uploaded`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [fieldKey, fieldLabel, submissionId]);

  const handleRemove = async () => {
    if (!doc) return;
    try {
      await api.delete(`/submissions/${submissionId}/documents/${doc.id}`);
      setDoc(null);
      onRemoved?.(doc.id);
      toast.success('Document removed');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Remove failed');
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize: maxSizeMB * 1024 * 1024,
    multiple: false,
    onDropRejected: ([rejection]) => {
      const code = rejection?.errors[0]?.code;
      toast.error(code === 'file-too-large' ? `${rejection.file.name} is larger than ${maxSizeMB}MB`
        : code === 'file-invalid-type' ? `${rejection.file.name}: allowed types are ${acceptLabel}`
        : rejection?.errors[0]?.message || 'File not accepted');
    },
  });

  if (doc) {
    return (
      <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded">
        <CheckCircle size={15} className="text-green-500 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-xs font-medium text-gray-800 truncate">{doc.fileName}</div>
          <div className="text-xs text-gray-400">Uploaded</div>
        </div>
        {!isSubmitted && (
          <button onClick={handleRemove} className="text-gray-400 hover:text-red-500 flex-shrink-0">
            <X size={14} />
          </button>
        )}
      </div>
    );
  }

  if (isSubmitted) return <div className="border border-border rounded p-3 text-xs text-gray-400">Not uploaded</div>;

  return (
    <div {...getRootProps()} className={`border-2 border-dashed rounded p-4 cursor-pointer text-center transition-colors ${isDragActive ? 'border-primary bg-blue-50' : 'border-border hover:border-primary/50 hover:bg-gray-50'}`}>
      <input {...getInputProps()} />
      {uploading ? (
        <div className="text-xs text-gray-500">Uploading...</div>
      ) : (
        <>
          <Upload size={18} className="text-gray-300 mx-auto mb-1" />
          <div className="text-xs text-gray-500">{isDragActive ? 'Drop file here' : 'Click or drag to upload'}</div>
          <div className="text-xs text-gray-400 mt-0.5">{acceptLabel} · Max {maxSizeMB}MB</div>
        </>
      )}
    </div>
  );
}

// Several files in one slot. Each file is its own document: the first under fieldKey, the rest under
// fieldKey__2, fieldKey__3 … (the server keeps one file per fieldKey). PortalLayout's docsFor() finds them all.
export function MultiFileUpload({ fieldKey, fieldLabel, files, onUploaded, onRemoved, accept = DEFAULT_ACCEPT, acceptLabel = DEFAULT_ACCEPT_LABEL, maxSizeMB = 5 }) {
  const submissionId = useContext(SubmissionIdContext);
  const isSubmitted = useContext(SubmittedContext);
  const [uploading, setUploading] = useState(false);

  const onDrop = async (dropped) => {
    if (!dropped.length) return;
    setUploading(true);
    const taken = new Set(files.map(f => f.fieldKey));
    let n = 1;
    for (const file of dropped) {
      while (taken.has(n === 1 ? fieldKey : `${fieldKey}__${n}`)) n++;
      const key = n === 1 ? fieldKey : `${fieldKey}__${n}`;
      taken.add(key);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fieldKey', key);
      formData.append('fieldLabel', fieldLabel);
      try {
        const res = await api.post(`/submissions/${submissionId}/documents`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        onUploaded?.(res.data);
        toast.success(`${file.name} uploaded`);
      } catch (err) {
        toast.error(`${file.name}: ${err.response?.data?.error || 'Upload failed'}`);
      }
    }
    setUploading(false);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept, maxSize: maxSizeMB * 1024 * 1024, multiple: true, disabled: uploading,
    onDropRejected: (rejections) => rejections.forEach(({ file, errors }) => toast.error(
      errors[0]?.code === 'file-too-large' ? `${file.name} is larger than ${maxSizeMB}MB`
        : errors[0]?.code === 'file-invalid-type' ? `${file.name}: allowed types are ${acceptLabel}` : errors[0]?.message || 'File not accepted')),
  });

  return (
    <div className="space-y-2">
      {files.map(f => <FileUpload key={f.id} fieldKey={f.fieldKey} fieldLabel={fieldLabel} existingDoc={f} onRemoved={onRemoved} />)}
      {isSubmitted ? (!files.length && <div className="border border-border rounded p-3 text-xs text-gray-400">Not uploaded</div>) : (
        <div {...getRootProps()} className={`border-2 border-dashed rounded p-4 cursor-pointer text-center transition-colors ${isDragActive ? 'border-primary bg-blue-50' : 'border-border hover:border-primary/50 hover:bg-gray-50'}`}>
          <input {...getInputProps()} />
          {uploading ? <div className="text-xs text-gray-500">Uploading...</div> : (
            <>
              <Upload size={18} className="text-gray-300 mx-auto mb-1" />
              <div className="text-xs text-gray-500">{isDragActive ? 'Drop files here' : files.length ? '+ Add more files' : 'Click or drag to upload (you can pick several files)'}</div>
              <div className="text-xs text-gray-400 mt-0.5">{acceptLabel} · Max {maxSizeMB}MB each</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
