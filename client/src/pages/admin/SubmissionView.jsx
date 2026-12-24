import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { ArrowLeft, Download, FileText, Unlock, File, Loader2 } from 'lucide-react';
import { checkFees, FEE_CHECK_LABELS } from '../portal/isi-renewal/FeeDetails';
import { certCountMismatch, TECH_DOCS } from '../portal/peso/TechnicalFee';
import { DOCS as AGENT_DOCS } from '../portal/peso/IndianAgent';
import { DOCS as APP_DOCS } from '../portal/peso/ApplicationDetails';
import { SETS } from '../portal/peso/Certificates';
import { PESO_TABS } from '../portal/pesoTabs';

// PESO Ex uploads are shown under the form's current wording, not the label saved at upload time
const EX_LABELS = Object.fromEntries([...TECH_DOCS, ...AGENT_DOCS, ...APP_DOCS, ...Object.values(SETS).flatMap(s => s.docs)]);

const SECTIONS_BY_TYPE = {
  FMCS: [
    { key: 'registration', label: 'Registration Form' },
    { key: 'organization', label: 'Organization Profile' },
    { key: 'management', label: 'Management Details' },
    { key: 'manufacturing', label: 'Manufacturing Process' },
    { key: 'packaging', label: 'Packaging & Brand Details' },
    { key: 'testing', label: 'Testing & Inspection' },
    { key: 'testReport', label: 'Test Report Details' },
    { key: 'declaration', label: 'Declaration & Undertaking' },
  ],
  ISI: [
    { key: 'checklist', label: 'Document Checklist' },
    { key: 'firmOffice', label: 'Firm, Office & Registration' },
    { key: 'factory', label: 'Factory Details' },
    { key: 'standard', label: 'Indian Standard & Product Variety' },
    { key: 'management', label: 'Management Details' },
    { key: 'manufacturing', label: 'Manufacturing Process' },
    { key: 'packaging', label: 'Packaging & Brand Details' },
    { key: 'testing', label: 'Testing & Inspection' },
    { key: 'testReport', label: 'Test Report Details' },
    { key: 'declaration', label: 'Declaration & Undertaking' },
  ],
  CRS: [
    { key: 'account', label: 'Registration & Manufacturing Unit' },
    { key: 'address', label: 'Manufacturing Unit & Correspondence Address' },
    { key: 'testRequest', label: 'Test Request' },
    { key: 'checklist', label: 'Required Documents' },
    { key: 'product', label: 'Product & Testing' },
    { key: 'modelBrand', label: 'Model & Brand Mapping' },
    { key: 'brand', label: 'Brand Details' },
    { key: 'management', label: 'Management Details' },
    { key: 'contact', label: 'Contact Person' },
    { key: 'air', label: 'AIR / Authorized Signatory' },
    { key: 'uploads', label: 'Upload Documents' },
  ],
  WPC: [
    { key: 'checklist', label: 'Document Checklist' },
    { key: 'serviceRequest', label: 'Service Request Form' },
    { key: 'authorization', label: 'Authorization Format' },
  ],
  ISI_RENEWAL: [
    { key: 'checklist', label: 'Document Checklist' },
    { key: 'certificate', label: 'Certificate Details' },
    { key: 'production', label: 'Production Return Details' },
    { key: 'advanceFeePaid', label: 'Advance Marking Fee Paid' },
    { key: 'renewal', label: 'Renewal Details' },
    { key: 'authentication', label: 'Authentication & Declaration' },
    { key: 'selfCompliance', label: 'Self Compliance Report' },
    { key: 'consignee', label: 'Consignee Details' },
    { key: 'fee', label: 'Fee Details & Payment' },
  ],
};

export default function SubmissionView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(null);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingDocs, setDownloadingDocs] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState(null);

  const loadSubmission = () => {
    setLoading(true);
    setError(null);
    api.get(`/admin/submissions/${id}`)
      .then(res => setSubmission(res.data))
      .catch(err => {
        const notFound = err.response?.status === 404;
        setError(notFound ? 'Submission not found' : 'Failed to load submission — check your connection and retry');
        toast.error(notFound ? 'Submission not found' : 'Failed to load submission');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadSubmission(); }, [id]);

  const handleDownloadExcel = async () => {
    setDownloadingExcel(true);
    try {
      const res = await api.get(`/admin/submissions/${id}/excel`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url;
      a.download = `${submission.user.username}_BIS_Form.xlsx`; a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err.response?.status === 501) {
        const text = await err.response.data.text();
        toast.error(JSON.parse(text).error);
      } else {
        toast.error('Failed to download Excel');
      }
    }
    finally { setDownloadingExcel(false); }
  };

  const handleDownloadDocs = async () => {
    setDownloadingDocs(true);
    try {
      const res = await api.get(`/admin/submissions/${id}/docs`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url;
      a.download = `${submission.user.username}_documents.zip`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Failed to download documents'); }
    finally { setDownloadingDocs(false); }
  };

  const handleDownloadDoc = async (doc) => {
    setDownloadingDocId(doc.id);
    try {
      const res = await api.get(`/admin/submissions/${id}/documents/${doc.id}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a'); a.href = url; a.download = doc.fileName; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Failed to download document'); }
    finally { setDownloadingDocId(null); }
  };

  const handleUnlock = async () => {
    if (!window.confirm('Allow client to edit this form again?')) return;
    try {
      await api.patch(`/admin/submissions/${id}/unlock`);
      setSubmission(p => ({ ...p, status: 'IN_PROGRESS' }));
      toast.success('Form unlocked for editing');
    } catch { toast.error('Failed to unlock'); }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;
  if (!submission) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-red-500">
      <span>{error || 'Submission not found'}</span>
      <div className="flex gap-2">
        <button onClick={loadSubmission} className="btn-secondary">Retry</button>
        <button onClick={() => navigate('/admin')} className="btn-secondary">Back to Dashboard</button>
      </div>
    </div>
  );

  const formData = submission.formData || {};
  // PESO sections depend on the category the client chose, so they come from the client's own tab list
  const formSections = submission.formType === 'PESO'
    ? PESO_TABS.filter(t => (t.key !== 'checklist' || Object.keys(formData.checklist || {}).length || submission.documents?.some(d => d.fieldKey.startsWith('checklist'))) && (!t.show || t.show(formData)))
    : SECTIONS_BY_TYPE[submission.formType] || SECTIONS_BY_TYPE.FMCS;
  // Files left behind when the client changes the category or application type after uploading: no tab shows them, but the ZIP has them
  const otherDocs = (submission.documents || []).filter(d => !formSections.some(s => d.fieldKey.startsWith(s.key)));
  const SECTIONS = otherDocs.length ? [...formSections, { key: 'other', label: `Other files (${otherDocs.length})` }] : formSections;
  const effectiveTab = activeTab && SECTIONS.some(s => s.key === activeTab) ? activeTab : SECTIONS[0].key;

  const activeData = formData[effectiveTab] || {};
  const activeDocs = effectiveTab === 'other' ? otherDocs : submission.documents?.filter(d => d.fieldKey.startsWith(effectiveTab)) || [];

  return (
    <div className="min-h-screen bg-surface">
      <nav className="bg-primary px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/admin')} className="text-white/70 hover:text-white">
            <ArrowLeft size={18} />
          </button>
          <span className="text-white font-semibold text-sm">
            {submission.user.username} · Form Submission
          </span>
        </div>
        <div className="flex items-center gap-2">
          {submission.status === 'SUBMITTED' && (
            <button onClick={handleUnlock} className="text-white/70 hover:text-white text-xs flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/30 hover:border-white/60">
              <Unlock size={13} /> Unlock
            </button>
          )}
          <button onClick={handleDownloadExcel} disabled={downloadingExcel}
            className="text-white/70 hover:text-white text-xs flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/30 hover:border-white/60 disabled:opacity-60">
            {downloadingExcel ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />} Excel
          </button>
          <button onClick={handleDownloadDocs} disabled={downloadingDocs}
            className="text-white/70 hover:text-white text-xs flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/30 hover:border-white/60 disabled:opacity-60">
            {downloadingDocs ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} Docs ZIP
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="card p-4 mb-6 flex items-center gap-6 text-sm">
          <div><span className="text-gray-500">Status:</span> <span className={`font-medium ${submission.status === 'SUBMITTED' ? 'text-green-600' : submission.status === 'IN_PROGRESS' ? 'text-yellow-600' : 'text-gray-500'}`}>{submission.status.replace('_', ' ')}</span></div>
          <div><span className="text-gray-500">Last updated:</span> <span className="font-medium">{new Date(submission.updatedAt).toLocaleString('en-IN')}</span></div>
          <div><span className="text-gray-500">Documents:</span> <span className="font-medium">{submission.documents?.length || 0} files</span></div>
        </div>

        <div className="flex gap-1 overflow-x-auto mb-0 pb-0">
          {SECTIONS.map(s => (
            <button key={s.key} onClick={() => setActiveTab(s.key)}
              className={`px-3 py-2 text-xs font-medium rounded-t whitespace-nowrap border-b-2 transition-colors ${effectiveTab === s.key ? 'bg-white border-primary text-primary' : 'bg-gray-100 border-transparent text-gray-500 hover:text-gray-700'}`}>
              {s.label}
            </button>
          ))}
        </div>

        <div className="card rounded-tl-none">
          <div className="section-header rounded-none">{SECTIONS.find(s => s.key === effectiveTab)?.label}</div>
          <div className="p-6">
            {effectiveTab === 'other' && (
              <p className="text-xs text-gray-500">These files are not needed for this application type. The client probably uploaded them before changing the type. They are also in the Docs ZIP.</p>
            )}
            {submission.formType === 'PESO' && effectiveTab === 'technical' && (() => {
              const m = certCountMismatch(formData);
              return m && (
                <div className="mb-4 bg-yellow-50 border border-yellow-300 rounded-lg px-4 py-3 text-xs text-yellow-800">
                  ⚠ Fee check: {m.count} certificate(s) entered for the fee, but Equipment Details lists {m.certs} different certificate number(s). Verify before paying.
                </div>
              );
            })()}
            {submission.formType === 'ISI_RENEWAL' && effectiveTab === 'fee' && (() => {
              const { issues } = checkFees(activeData);
              const keys = Object.keys(issues);
              return keys.length > 0 && (
                <div className="mb-4 bg-yellow-50 border border-yellow-300 rounded-lg px-4 py-3 text-xs text-yellow-800">
                  ⚠ Fee check: {keys.map(k => `${FEE_CHECK_LABELS[k]} entered ₹${activeData[k]}, expected ₹${issues[k].toLocaleString('en-IN')}`).join('; ')}. Verify against the BIS portal before filing.
                </div>
              );
            })()}
            {Object.keys(activeData).length === 0 && activeDocs.length === 0 ? (
              <p className="text-gray-400 text-sm">No data filled for this section.</p>
            ) : (
              <>
                <div className="space-y-2">
                  {Object.entries(activeData).map(([key, value]) => {
                    const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                    const isObjectArray = Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && value[0] !== null;
                    const isPlainObject = !Array.isArray(value) && typeof value === 'object' && value !== null;
                    if (isPlainObject) {
                      return (
                        <div key={key} className="py-2 border-b border-gray-100 last:border-0">
                          <div className="text-sm font-medium text-gray-600 mb-2">{label}</div>
                          <div className="pl-4 space-y-1">
                            {Object.entries(value).map(([subKey, subValue]) => (
                              <div key={subKey} className="grid grid-cols-2 gap-4">
                                <div className="text-xs text-gray-500">{subKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
                                <div className="text-sm text-gray-900">{String(subValue || '—')}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    if (isObjectArray) {
                      const cols = Object.keys(value[0]);
                      return (
                        <div key={key} className="py-2 border-b border-gray-100 last:border-0">
                          <div className="text-sm font-medium text-gray-600 mb-2">{label}</div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border border-gray-200 rounded">
                              <thead>
                                <tr className="bg-gray-50">
                                  {cols.map(c => <th key={c} className="text-left px-2 py-1.5 font-medium text-gray-500 border-b border-gray-200 whitespace-nowrap">{c.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</th>)}
                                </tr>
                              </thead>
                              <tbody>
                                {value.map((row, i) => (
                                  <tr key={i} className={i % 2 ? 'bg-gray-50/50' : ''}>
                                    {cols.map(c => <td key={c} className="px-2 py-1.5 border-b border-gray-100 text-gray-900">{String(row[c] ?? '') || '—'}</td>)}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div key={key} className="grid grid-cols-2 gap-4 py-2 border-b border-gray-100 last:border-0">
                        <div className="text-sm font-medium text-gray-600">{label}</div>
                        <div className="text-sm text-gray-900">{Array.isArray(value) ? value.join(', ') : String(value || '—')}</div>
                      </div>
                    );
                  })}
                </div>
                {activeDocs.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Uploaded Documents</h3>
                    <div className="space-y-2">
                      {activeDocs.map(doc => (
                        <button key={doc.id} onClick={() => handleDownloadDoc(doc)}
                          disabled={downloadingDocId === doc.id}
                          className="w-full flex items-center gap-3 p-3 bg-gray-50 hover:bg-blue-50 rounded border border-gray-100 hover:border-primary/30 text-left transition-colors disabled:opacity-60">
                          <File size={15} className="text-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-medium text-gray-700">{(formData.application?.category === 'ex_electrical' && EX_LABELS[doc.fieldKey]) || doc.fieldLabel}</div>
                            <div className="text-xs text-gray-500 truncate">{doc.fileName}</div>
                          </div>
                          <div className="text-xs text-gray-400">{new Date(doc.uploadedAt).toLocaleDateString('en-IN')}</div>
                          {downloadingDocId === doc.id
                            ? <Loader2 size={14} className="text-gray-400 shrink-0 animate-spin" />
                            : <Download size={14} className="text-gray-400 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
