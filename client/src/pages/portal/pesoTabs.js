import DocumentChecklist from './peso/DocumentChecklist';
import Registration from './peso/Registration';
import ApplicationDetails from './peso/ApplicationDetails';
import EquipmentDetails from './peso/EquipmentDetails';
import Certificates from './peso/Certificates';
import IndianAgent from './peso/IndianAgent';
import TechnicalFee from './peso/TechnicalFee';

export const PESO_TABS = [
  { key: 'checklist', label: 'Document Checklist', path: '' },
  { key: 'registration', label: 'PESO Registration', path: 'registration' },
  { key: 'application', label: 'Application & Product', path: 'application' },
  { key: 'equipment', label: 'Equipment Details', path: 'equipment' },
  { key: 'certificates', label: 'Certificates', path: 'certificates' },
  { key: 'agent', label: 'Indian Agent', path: 'indian-agent' },
  { key: 'technical', label: 'Technical & Fee', path: 'technical-fee' },
];

export const PESO_TAB_COMPONENTS = {
  checklist: DocumentChecklist,
  registration: Registration,
  application: ApplicationDetails,
  equipment: EquipmentDetails,
  certificates: Certificates,
  agent: IndianAgent,
  technical: TechnicalFee,
};
