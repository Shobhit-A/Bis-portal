import { Download } from 'lucide-react';
import { Field } from '../../../components/FormField';
import { PesoDoc, missingDocs } from './PesoDoc';

export const DOCS = [
  ['agent_incorporation', 'Certificate of Incorporation / Partnership Deed / LLP document / GST with PAN (proprietorship)'],
  ['agent_authorisation_letter', 'OEM authorisation letter to the Chief Controller of Explosives, Nagpur (from the manufacturer)'],
  ['agent_service_agreement', 'Executed service agreement with the Indian distributor / service provider (commissioning, repairs, spares and after-sales support)'],
  ['agent_company_profile', 'Company profile of the Indian agent / service provider'],
  ['agent_service_team', 'Technical service team list with qualifications, OEM training evidence and service infrastructure'],
];

export const isImported = (formData) => formData.application?.origin !== 'indian';

IndianAgent.isComplete = (formData, getDocForField = () => null) => {
  if (!isImported(formData)) return [];
  const d = formData.agent || {};
  const missing = [];
  if (!d.agentName) missing.push('Indian Agent / Service Provider Name');
  if (!d.agentAddress) missing.push('Indian Agent Address');
  if (!d.agentSignatoryName) missing.push('Indian Agent Authorised Signatory Name');
  if (!d.agentSignatoryDesignation) missing.push('Indian Agent Authorised Signatory Designation');
  return [...missing, ...missingDocs(DOCS, getDocForField)];
};

export default function IndianAgent({ formData, updateSection, isSubmitted, ...docProps }) {
  const data = formData.agent || {};
  const set = (key, val) => updateSection('agent', { ...data, [key]: val });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });

  // The Indian agent is often the applicant company itself
  const copyApplicant = () => {
    const a = formData.application || {};
    const address = [[a.partyPlotType, a.partyPlotNo].filter(Boolean).join(' '), a.partyAddress, a.partyVillage, a.partyCity, a.partyTaluka, a.partyDistrict, a.partyState, a.partyPincode].filter((v, i, all) => v && all.indexOf(v) === i).join(', ');
    updateSection('agent', { ...data, agentName: a.applicantName || data.agentName, agentAddress: address || data.agentAddress,
      agentPan: formData.registration?.pan || data.agentPan, agentSignatoryName: a.signatoryName || data.agentSignatoryName,
      agentSignatoryDesignation: a.signatoryDesignation || data.agentSignatoryDesignation });
  };

  if (!isImported(formData)) {
    return (
      <div className="card p-10 text-center text-sm text-gray-500">
        Not required — you selected <span className="font-medium">Made in India</span> on the Application Form tab. Continue to the next tab.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Indian Agent / Service Provider (imported equipment)</div>
        <div className="p-6 space-y-4">
          {!isSubmitted && (
            <button type="button" onClick={copyApplicant} className="btn-secondary text-xs">
              Same as applicant: copy from Application Form
            </button>
          )}
          <Field label="Agent / Service Provider Name" required><input {...d('agentName')} /></Field>
          <Field label="Correspondence Address" required><textarea rows={2} {...d('agentAddress')} /></Field>
          <div className="form-row">
            <Field label="GST Number" hint="Where applicable"><input {...d('agentGst')} /></Field>
            <Field label="PAN" hint="Where applicable"><input {...d('agentPan')} /></Field>
          </div>
          <div className="form-row">
            <Field label="Authorised Signatory Name" required><input {...d('agentSignatoryName')} /></Field>
            <Field label="Designation" required><input {...d('agentSignatoryDesignation')} /></Field>
          </div>
          {DOCS.map(doc => (
            <div key={doc[0]} className="space-y-1">
              <PesoDoc doc={doc} required {...docProps} />
              {doc[0] === 'agent_authorisation_letter' && (
                <a href="/templates/PESO_Ex_OEM_Authority_Letter_Format.docx" download
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
                  <Download size={13} /> Download OEM Authority Letter Format (Template)
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
