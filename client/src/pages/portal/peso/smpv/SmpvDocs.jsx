import { PesoDoc, missingDocs } from '../PesoDoc';
import { requiredDocs, isAlteration, OTHER } from './smpv';

SmpvDocs.isComplete = (formData, getDocForField = () => null) => missingDocs(requiredDocs(formData), getDocForField);

// The list depends on the application type, the gases and the purpose, so it is worked out in smpv.js
export default function SmpvDocs({ formData, ...docProps }) {
  const docs = requiredDocs(formData);
  return (
    <div className="card">
      <div className="section-header">Documents & Drawings</div>
      <div className="p-6 space-y-4">
        {!formData.application?.smpvType
          ? <p className="text-sm text-gray-500">Choose the application type on the Application Form tab first.</p>
          : <>
            <p className="text-xs text-gray-500">
              Drawings must be to scale. {isAlteration(formData) && 'Mark new facilities in red and facilities to be removed in yellow. '}
              PESO may ask for any other document it needs.
            </p>
            {docs.map(doc => <PesoDoc key={doc[0]} doc={doc} required {...docProps} />)}
            <PesoDoc doc={OTHER} {...docProps} />
          </>}
      </div>
    </div>
  );
}
