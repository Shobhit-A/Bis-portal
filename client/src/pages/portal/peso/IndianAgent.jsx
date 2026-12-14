import { Field } from '../../../components/FormField';
import { PesoDoc, missingDocs } from './PesoDoc';

const DOCS = [
  ['agent_incorporation', 'Certificate of Incorporation / Partnership Deed / LLP document / GST with PAN (proprietorship)'],
  ['agent_authorisation_letter', 'Authorisation letter from the manufacturer to the Chief Controller of Explosives'],
  ['agent_service_agreement', 'Service agreement (spares, repair, commissioning and after-sales service)'],
];

const isImported = (formData) => formData.application?.origin !== 'indian';

IndianAgent.isComplete = (formData, getDocForField = () => null) => {
  if (!isImported(formData)) return [];
  const d = formData.agent || {};
  const missing = [];
  if (!d.agentName) missing.push('Indian Agent / Service Provider Name');
  if (!d.agentAddress) missing.push('Indian Agent Address');
  return [...missing, ...missingDocs(DOCS, getDocForField)];
};

export default function IndianAgent({ formData, updateSection, isSubmitted, ...docProps }) {
  const data = formData.agent || {};
  const set = (key, val) => updateSection('agent', { ...data, [key]: val });
  const d = (key) => ({ value: data[key] || '', onChange: e => set(key, e.target.value), disabled: isSubmitted, className: 'input' });

  if (!isImported(formData)) {
    return (
      <div className="card p-10 text-center text-sm text-gray-500">
        Not required — you selected <span className="font-medium">Made in India</span> on the Application tab. Continue to the next tab.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="section-header">Indian Agent / Service Provider (imported cameras)</div>
        <div className="p-6 space-y-4">
          <Field label="Agent / Service Provider Name" required><input {...d('agentName')} /></Field>
          <Field label="Address" required><textarea rows={2} {...d('agentAddress')} /></Field>
          {DOCS.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
        </div>
      </div>
    </div>
  );
}
