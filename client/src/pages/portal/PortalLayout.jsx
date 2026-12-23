import { useState, useEffect, useCallback, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../../lib/AuthContext';
import api from '../../lib/axios';
import toast from 'react-hot-toast';
import { LogOut, CheckCircle, Clock, Save, ArrowLeft } from 'lucide-react';
import { SubmissionIdContext, SubmittedContext } from '../../components/FormField';

export default function PortalLayout({ basePath, TABS: ALL_TABS, tabComponents }) {
  const { user, logout } = useAuth();
  const { submissionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [submission, setSubmission] = useState(null);
  const [formData, setFormData] = useState({});
  // A tab with `show(formData)` appears only when it returns true (PESO tabs depend on the chosen category)
  const TABS = ALL_TABS.filter(t => !t.show || t.show(formData));
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const saveTimer = useRef(null);
  const unsaved = useRef(false); // typed but not yet stored on the server

  // Warn before closing the tab while answers are still unsaved
  useEffect(() => {
    const warn = (e) => { if (unsaved.current) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  useEffect(() => {
    api.get(`/submissions/${submissionId}`)
      .then(res => {
        setSubmission(res.data);
        setFormData(res.data.formData || {});
      })
      .catch(() => toast.error('Failed to load form data'));
  }, [submissionId]);

  const saveData = useCallback(async (data) => {
    if (submission?.status === 'SUBMITTED') return;
    setSaving(true);
    try {
      await api.put(`/submissions/${submissionId}`, { formData: data });
      unsaved.current = false;
      setLastSaved(new Date());
      return true;
    } catch (err) {
      if (err.response?.status !== 403) toast.error('Not saved — check your connection. Your answers are still on this page.', { id: 'autosave' });
      return false;
    } finally {
      setSaving(false);
    }
  }, [submission?.status, submissionId]);

  const updateSection = useCallback((sectionKey, sectionData) => {
    setFormData(prev => {
      const updated = { ...prev, [sectionKey]: sectionData };
      unsaved.current = true;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => saveData(updated), 2000);
      return updated;
    });
  }, [saveData]);

  const handleManualSave = async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (await saveData(formData)) toast.success('Progress saved');
  };

  const handleSubmit = async () => {
    const incomplete = TABS.findIndex((_, i) => missingOnTab(i).length);
    if (incomplete !== -1) {
      toast.error(`Please complete "${TABS[incomplete].label}" first: ${missingOnTab(incomplete).join(', ')}`);
      navigate(`${formBasePath}/${TABS[incomplete].path}`);
      return;
    }
    if (!window.confirm('Submit the form? You will not be able to edit after submission unless admin unlocks it.')) return;
    if (saveTimer.current) clearTimeout(saveTimer.current); // submit carries the latest answers; a late autosave would race it
    setSubmitting(true);
    try {
      await api.post(`/submissions/${submissionId}/submit`, { formData });
      unsaved.current = false;
      setSubmission(prev => ({ ...prev, status: 'SUBMITTED' }));
      toast.success('Form submitted successfully!');
      navigate(`${basePath}/${submissionId}/submitted`);
    } catch (err) {
      saveData(formData); // the cancelled autosave still needs to happen if submit didn't go through
      toast.error(err.response?.data?.error || 'Submit failed');
    } finally {
      setSubmitting(false);
    }
  };

  const isSubmitted = submission?.status === 'SUBMITTED';
  const docs = submission?.documents || [];

  // A slot can hold several files: fieldKey, then fieldKey__2, fieldKey__3 … (see MultiFileUpload)
  const docsFor = (fieldKey) => docs.filter(d => d.fieldKey === fieldKey || d.fieldKey.startsWith(`${fieldKey}__`));
  const getDocForField = (fieldKey) => docsFor(fieldKey)[0];
  const onDocUploaded = (doc) => setSubmission(prev => ({ ...prev, documents: [...(prev?.documents || []).filter(d => d.fieldKey !== doc.fieldKey), doc] }));
  const onDocRemoved = (docId) => setSubmission(prev => ({ ...prev, documents: (prev?.documents || []).filter(d => d.id !== docId) }));

  const formBasePath = `${basePath}/${submissionId}`;
  const activeTab = TABS.findIndex(t => {
    const path = location.pathname.replace(formBasePath, '').replace(/^\//, '');
    return t.path === path || (t.path === '' && path === '');
  });

  const currentIndex = Math.max(0, activeTab);
  const sharedProps = { formData, updateSection, getDocForField, docsFor, onDocUploaded, onDocRemoved, isSubmitted };

  // A tab component may export `isComplete(formData, getDocForField)` returning an
  // array of missing-field labels (empty = complete). Tabs without one (checklists,
  // read-only summaries) are never blocked. Forward navigation past an incomplete tab
  // is refused; going back is always allowed.
  const missingOnTab = (idx) => {
    const tab = TABS[idx];
    const isComplete = tabComponents[tab?.key]?.isComplete;
    if (!isComplete || isSubmitted) return [];
    return isComplete(formData, getDocForField) || [];
  };

  const goToTab = (targetIdx) => {
    if (targetIdx <= currentIndex) {
      navigate(`${formBasePath}/${TABS[targetIdx].path}`);
      return;
    }
    for (let i = currentIndex; i < targetIdx; i++) {
      const missing = missingOnTab(i);
      if (missing.length) {
        toast.error(`Please fill in before continuing: ${missing.join(', ')}`);
        if (i !== currentIndex) navigate(`${formBasePath}/${TABS[i].path}`);
        return;
      }
    }
    navigate(`${formBasePath}/${TABS[targetIdx].path}`);
  };

  // Editing before the saved answers arrive would autosave over them
  if (!submission) return <div className="min-h-screen bg-surface flex items-center justify-center text-sm text-gray-400">Loading form...</div>;

  return (
    <SubmissionIdContext.Provider value={submissionId}>
      <SubmittedContext.Provider value={isSubmitted}>
      <div className="min-h-screen bg-surface flex flex-col">
        <div className="sticky top-0 z-20 shrink-0">
          <nav className="bg-white border-b border-border shadow-sm px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate(basePath)} className="text-gray-400 hover:text-primary" title="Back to My Forms">
                <ArrowLeft size={16} />
              </button>
              <img src="/logo.png" alt="Absolute Veritas" className="h-9 w-auto object-contain" />
              <div>
                <span className="text-gray-900 font-semibold text-sm">{submission?.label || 'Absolute Veritas Form Submission'}</span>
                {isSubmitted && <span className="ml-3 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Submitted</span>}
              </div>
            </div>
            <div className="flex items-center gap-4">
              {!isSubmitted && (
                <div className="flex items-center gap-2">
                  {saving ? (
                    <span className="text-gray-400 text-xs flex items-center gap-1"><Clock size={11} /> Saving...</span>
                  ) : lastSaved ? (
                    <span className="text-gray-400 text-xs flex items-center gap-1"><CheckCircle size={11} /> Saved {lastSaved.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                  ) : null}
                  <button onClick={handleManualSave} className="text-gray-500 hover:text-primary text-xs flex items-center gap-1 px-2 py-1 rounded border border-border hover:border-primary/50">
                    <Save size={12} /> Save
                  </button>
                </div>
              )}
              <span className="text-gray-400 text-xs">{user?.username}</span>
              <button onClick={() => { logout(); navigate('/login'); }} className="text-gray-500 hover:text-primary text-xs flex items-center gap-1.5">
                <LogOut size={13} /> Sign out
              </button>
            </div>
          </nav>

          <div className="bg-white border-b border-border px-6 py-3 overflow-x-auto">
            <div className="flex gap-1 min-w-max">
              {TABS.map((tab, idx) => (
                <button key={tab.key}
                  onClick={() => goToTab(idx)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${idx === currentIndex ? 'bg-primary text-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'}`}>
                  <span className="mr-1.5 opacity-60">{idx + 1}.</span>{tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="px-8 py-8">
            {isSubmitted && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded flex items-center gap-3">
                <CheckCircle size={18} className="text-green-500 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-green-800">Form Submitted</div>
                  <div className="text-xs text-green-600 mt-0.5">Your form has been submitted. You can view your data below. Contact us to make changes.</div>
                </div>
              </div>
            )}

            {/* On the last tab, everything still missing on any tab, with a link to it, before the client presses Submit */}
            {!isSubmitted && currentIndex === TABS.length - 1 && !location.pathname.includes('submitted') && (() => {
              const left = TABS.map((t, i) => [t, i, missingOnTab(i)]).filter(([, , m]) => m.length);
              return left.length > 0 && (
                <div className="card mb-6 border-amber-300 bg-amber-50 p-4">
                  <div className="text-sm font-semibold text-amber-900 mb-2">Still to do before you can submit</div>
                  <ul className="space-y-1.5">
                    {left.map(([t, i, m]) => (
                      <li key={t.key} className="text-xs text-amber-900">
                        <button onClick={() => navigate(`${formBasePath}/${TABS[i].path}`)} className="font-semibold text-primary hover:underline">{t.label}</button>: {m.join(', ')}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}
            <Routes>
              {TABS.map((tab, idx) => {
                const Component = tabComponents[tab.key];
                const extraProps = idx === TABS.length - 1 ? { onSubmit: handleSubmit, submitting } : {};
                return tab.path === ''
                  ? <Route key={tab.key} index element={<Component {...sharedProps} {...extraProps} />} />
                  : <Route key={tab.key} path={tab.path} element={<Component {...sharedProps} {...extraProps} />} />;
              })}
              <Route path="submitted" element={
                <div className="text-center py-16">
                  <CheckCircle size={48} className="text-green-500 mx-auto mb-4" />
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Form Submitted Successfully!</h2>
                  <p className="text-gray-500 text-sm mb-6">Our team at Absolute Veritas will review your information and get back to you shortly.</p>
                  <a href="mailto:info@absoluteveritas.com" className="btn-primary inline-block">Contact Us</a>
                </div>
              } />
            </Routes>

            {!location.pathname.includes('submitted') && (
              <div className="flex justify-between mt-8 pt-6 border-t border-border">
                <button onClick={() => goToTab(currentIndex - 1)}
                  disabled={currentIndex === 0} className="btn-secondary disabled:opacity-30">← Previous</button>
                {currentIndex < TABS.length - 1 ? (
                  <button onClick={() => goToTab(currentIndex + 1)} className="btn-primary">
                    Next →
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
      </SubmittedContext.Provider>
    </SubmissionIdContext.Provider>
  );
}
