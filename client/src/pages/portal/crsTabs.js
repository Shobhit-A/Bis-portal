import DocumentChecklist from './crs/DocumentChecklist';
import RegistrationDetails from './crs/RegistrationDetails';
import FormI from './crs/FormI';
import TestRequest from './crs/TestRequest';
import UploadDocuments from './crs/UploadDocuments';
import Preview from './crs/Preview';

// Same order as the CRS Excel: Organization Registration, Test Request, Required Documents, FORM-I, Upload Documents
export const CRS_TABS = [
  { key: 'registration', label: 'Organization Registration', path: '' },
  { key: 'testRequest', label: 'Test Request', path: 'test-request' },
  { key: 'checklist', label: 'Required Documents', path: 'checklist' },
  { key: 'formI', label: 'FORM-I', path: 'form-i' },
  { key: 'uploads', label: 'Upload Documents', path: 'upload-documents' },
  { key: 'preview', label: 'Preview', path: 'preview' },
];

export const CRS_TAB_COMPONENTS = {
  registration: RegistrationDetails,
  testRequest: TestRequest,
  checklist: DocumentChecklist,
  formI: FormI,
  uploads: UploadDocuments,
  preview: Preview,
};
