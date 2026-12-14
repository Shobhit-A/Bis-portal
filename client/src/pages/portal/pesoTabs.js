import ApplicationDetails from './peso/ApplicationDetails';
import Certificates from './peso/Certificates';
import IndianAgent from './peso/IndianAgent';
import TechnicalFee from './peso/TechnicalFee';

export const PESO_TABS = [
  { key: 'application', label: 'Application & Product', path: '' },
  { key: 'certificates', label: 'Certificates', path: 'certificates' },
  { key: 'agent', label: 'Indian Agent', path: 'indian-agent' },
  { key: 'technical', label: 'Technical & Fee', path: 'technical-fee' },
];

export const PESO_TAB_COMPONENTS = {
  application: ApplicationDetails,
  certificates: Certificates,
  agent: IndianAgent,
  technical: TechnicalFee,
};
