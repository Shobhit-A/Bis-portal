import DocumentChecklist from './crs/DocumentChecklist';
import RegistrationDetails from './crs/RegistrationDetails';
import TestReport from './crs/TestReport';
import UploadDocuments from './crs/UploadDocuments';
import Preview from './crs/Preview';

// Same order as the CRS Excel: Organization Registration, Test Report, Required Documents, Upload Documents
export const CRS_TABS = [
  { key: 'registration', label: 'Organization Registration', path: '' },
  { key: 'testReport', label: 'Test Report', path: 'test-report' },
  { key: 'checklist', label: 'Required Documents', path: 'checklist' },
  { key: 'uploads', label: 'Upload Documents', path: 'upload-documents' },
  { key: 'preview', label: 'Preview', path: 'preview' },
];

export const CRS_TAB_COMPONENTS = {
  registration: RegistrationDetails,
  testReport: TestReport,
  checklist: DocumentChecklist,
  uploads: UploadDocuments,
  preview: Preview,
};
