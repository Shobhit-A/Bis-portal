import { createElement } from 'react';
import DocumentChecklist from './peso/DocumentChecklist';
import Registration from './peso/Registration';
import ApplicationDetails from './peso/ApplicationDetails';
import EquipmentDetails from './peso/EquipmentDetails';
import Certificates from './peso/Certificates';
import IndianAgent, { isImported } from './peso/IndianAgent';
import TechnicalFee from './peso/TechnicalFee';
import GasManufacturing from './peso/gas/GasManufacturing';
import GasDesign from './peso/gas/GasDesign';
import GasSiteDocs from './peso/gas/GasSiteDocs';
import GasForeign from './peso/gas/GasForeign';
import GasRevalidation from './peso/gas/GasRevalidation';
import GasFee from './peso/gas/GasFee';
import ImportGoods from './peso/gasimport/ImportGoods';
import ImportStorage from './peso/gasimport/ImportStorage';
import ImportFee from './peso/gasimport/ImportFee';
import { isImport } from './peso/gasimport/gasImport';
import SmpvStorage from './peso/smpv/SmpvStorage';
import SmpvDocs from './peso/smpv/SmpvDocs';
import SmpvFee from './peso/smpv/SmpvFee';
import { isSmpv } from './peso/smpv/smpv';
import { isGas, isForeign, isReval, needsFullDetails, pdfLimit } from './peso/gas/gas';

// The category is chosen on the Application tab; the tabs after it depend on that choice
const ex = (fd) => fd.application?.category === 'ex_electrical';
const gasNew = needsFullDetails;

export const PESO_TABS = [
  { key: 'checklist', label: 'Document Checklist', path: '' },
  { key: 'registration', label: 'PESO Account Creation', path: 'registration' },
  { key: 'application', label: 'Application Form', path: 'application' },
  { key: 'equipment', label: 'Equipment Details', path: 'equipment', show: ex },
  { key: 'certificates', label: 'Test Certificates', path: 'certificates', show: ex },
  { key: 'agent', label: 'Indian Agent / Service Provider', path: 'indian-agent', show: (fd) => ex(fd) && isImported(fd) },
  { key: 'technical', label: 'Technical Documents & Fee', path: 'technical-fee', show: ex },
  { key: 'manufacturing', label: 'Factory & Staff', path: 'manufacturing', show: gasNew },
  { key: 'design', label: 'Product Design & Drawings', path: 'design', show: gasNew },
  { key: 'sitedocs', label: 'Site & Company Documents', path: 'site-documents', show: gasNew },
  { key: 'foreign', label: 'Foreign Manufacturer', path: 'foreign-manufacturer', show: (fd) => gasNew(fd) && isForeign(fd) },
  { key: 'revalidation', label: 'Renewal of Approval', path: 'revalidation', show: (fd) => isGas(fd) && isReval(fd) },
  { key: 'gasfee', label: 'Fee & Final Submission', path: 'fee', show: isGas },
  { key: 'importgoods', label: 'Goods to Import', path: 'import-goods', show: isImport },
  { key: 'importstore', label: 'Storage & Safety', path: 'import-storage', show: isImport },
  { key: 'importfee', label: 'Fee & Final Submission', path: 'import-fee', show: isImport },
  { key: 'smpvstore', label: 'Gases & Storage Tanks', path: 'gases-vessels', show: isSmpv },
  { key: 'smpvdocs', label: 'Documents & Drawings', path: 'smpv-documents', show: isSmpv },
  { key: 'smpvfee', label: 'Fee & Final Submission', path: 'smpv-fee', show: isSmpv },
];

// Adds pdfOnly to the props each gas tab passes down to its uploads
const withFileRules = (Tab) => Object.assign((props) => createElement(Tab, { ...props, pdfOnly: pdfLimit(props.formData) }), { isComplete: Tab.isComplete });

export const PESO_TAB_COMPONENTS = {
  checklist: DocumentChecklist,
  registration: Registration,
  application: withFileRules(ApplicationDetails),
  equipment: EquipmentDetails,
  certificates: Certificates,
  agent: IndianAgent,
  technical: TechnicalFee,
  manufacturing: withFileRules(GasManufacturing),
  design: withFileRules(GasDesign),
  sitedocs: withFileRules(GasSiteDocs),
  foreign: withFileRules(GasForeign),
  revalidation: withFileRules(GasRevalidation),
  gasfee: withFileRules(GasFee),
  importgoods: ImportGoods,
  importstore: ImportStorage,
  importfee: ImportFee,
  smpvstore: SmpvStorage,
  smpvdocs: SmpvDocs,
  smpvfee: SmpvFee,
};
