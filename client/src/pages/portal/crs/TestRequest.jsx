import { useState } from 'react';
import { X } from 'lucide-react';
import { Select } from '../../../components/FormField';
import LabelRow from './LabelRow';
import { ALL_STANDARDS, productsForStandard } from './ProductTesting';

// Wording as on the BIS CRS portal's "Generate Test Request" page; same lists as server/src/services/excelTemplateDropdowns.json
export const REQUEST_FOR = ['MAIN (For complete testing)', 'SUCCESSIVE (For series addition, CCL Update, revision of Standards, Amendment to Standards)'];
export const SUCCESSIVE_TYPES = ['Revision of Indian Standard', 'Amendment to Indian Standard', 'Others (Series addition, brand addition, CCL update etc)'];
const successive = d => d.requestFor === REQUEST_FOR[1];

TestRequest.isComplete = (formData) => {
  const d = formData.testRequest || {};
  const missing = [];
  if (!d.requestFor) missing.push('Request Generated For');
  if (successive(d) && !d.successiveType) missing.push('Successive Type');
  if (successive(d) && !d.trnAvailable) missing.push('Is Test Request Number available');
  if (successive(d) && d.trnAvailable === 'YES' && !d.trnNumber) missing.push('Test Request Number');
  if (!d.indianStandard) missing.push('Indian Standard (Test Request)');
  if (!d.productCategory) missing.push('Product Category (Test Request)');
  if (!d.productName) missing.push('Product Name (Test Request)');
  if (!d.brands?.[0]) missing.push('Lead Brand (Which is to be tested)');
  if (!d.models?.some(m => m.model)) missing.push('Model');
  if (d.models?.some(m => m.type === 'Lead' && !m.quantity)) missing.push('Quantity for the Lead model');
  return missing;
};

// "Add Brand" on a model row opens this, as on BIS: tick brands from Brand Details, then map them to the model
function MapBrands({ brands, mapped, onMap, onClose }) {
  const [picked, setPicked] = useState(mapped);
  const toggle = b => setPicked(p => p.includes(b) ? p.filter(x => x !== b) : [...p, b]);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 bg-primary text-white rounded-t-lg">
          <h2 className="font-semibold">Map Brands</h2>
          <button onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="p-6 space-y-4">
          <table className="w-full text-sm border border-border">
            <thead>
              <tr className="bg-primary text-white text-xs uppercase text-left">
                <th className="px-3 py-3 w-16">S.No</th>
                <th className="px-3 py-3 w-12"><input type="checkbox" aria-label="Select all brands" checked={brands.length > 0 && picked.length === brands.length}
                  onChange={e => setPicked(e.target.checked ? brands : [])} /></th>
                <th className="px-3 py-3">Brand Name</th>
              </tr>
            </thead>
            <tbody>
              {brands.length ? brands.map((b, i) => (
                <tr key={b} className="border-t border-border">
                  <td className="px-3 py-2 text-gray-500">{i + 1}</td>
                  <td className="px-3 py-2"><input type="checkbox" checked={picked.includes(b)} onChange={() => toggle(b)} aria-label={b} /></td>
                  <td className="px-3 py-2">{b}</td>
                </tr>
              )) : <tr><td colSpan={3} className="px-3 py-4 text-gray-400">Enter brand names in Brand Details first.</td></tr>}
            </tbody>
          </table>
          <div className="flex gap-3">
            <button type="button" onClick={() => onMap(picked)} disabled={!picked.length} className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50">Map Brand with Model</button>
            <button type="button" onClick={() => onMap([])} className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700">Remove Mapping</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TestRequest({ formData, updateSection, isSubmitted }) {
  const data = formData.testRequest || {};
  const set = (key, val) => updateSection('testRequest', { ...data, [key]: val });
  const account = formData.account || {};
  const a = formData.address || {};
  // Name and address come from the Organization Registration tab, as BIS fills them from the registration
  const mfgAddress = [a.mfgAddress, a.mfgState, a.mfgCountry || 'India', a.mfgZip, a.mfgContact].filter(Boolean).join(', ');
  // brands[0] is the lead brand (the one tested); the rest are series brands
  const brands = data.brands?.length ? data.brands : [''];
  const setBrands = list => set('brands', list);
  const models = data.models?.length ? data.models : [{}];
  const setModel = (i, key, val) => set('models', models.map((m, j) => j === i ? { ...m, [key]: val } : m));
  const cell = 'px-3 py-2 border-l border-border';
  const [mapFor, setMapFor] = useState(null); // model row whose brands are being mapped
  const brandList = [...new Set(brands.filter(Boolean))];
  const fromRegistration = text => <div className="text-sm font-semibold text-gray-900">{text || <span className="font-normal text-gray-400">Fill in on the Organization Registration tab</span>}</div>;

  return (
    <div className="space-y-6">
    <div className="card">
      <div className="section-header">Generate Test Request</div>
      <div className="p-6 space-y-5 max-w-3xl mx-auto">
        <LabelRow label="Dated" required><div className="text-sm font-semibold text-gray-900">{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-')}</div></LabelRow>
        <LabelRow label="Name of Manufacturer" required>{fromRegistration(account.unitName)}</LabelRow>
        <LabelRow label="Manufacturer Address" required>{fromRegistration(mfgAddress === 'India' ? '' : mfgAddress)}</LabelRow>
        <LabelRow label="Request Generated For" required>
          <Select value={data.requestFor} placeholder="Select Option" options={REQUEST_FOR}
            onChange={v => updateSection('testRequest', { ...data, requestFor: v, ...(v === REQUEST_FOR[1] ? {} : { successiveType: '', trnAvailable: '', trnNumber: '' }) })} />
        </LabelRow>
        {successive(data) && <>
          <LabelRow label="">
            <Select value={data.successiveType} placeholder="Select Successive Type" options={SUCCESSIVE_TYPES} onChange={v => set('successiveType', v)} />
          </LabelRow>
          <LabelRow label="Is Test Request Number available" required>
            <Select value={data.trnAvailable} placeholder="Select Option" options={['YES', 'NO']}
              onChange={v => updateSection('testRequest', { ...data, trnAvailable: v, ...(v === 'YES' ? {} : { trnNumber: '' }) })} />
          </LabelRow>
          {data.trnAvailable === 'YES' &&
            <LabelRow label="Test Request Number" required>
              <input className="input" value={data.trnNumber || ''} onChange={e => set('trnNumber', e.target.value)} disabled={isSubmitted} placeholder="Enter Test Request Number" />
            </LabelRow>}
        </>}
        <LabelRow label="Indian Standard" required>
          <Select value={data.indianStandard} placeholder="Select Indian Standard" options={ALL_STANDARDS}
            onChange={v => updateSection('testRequest', { ...data, indianStandard: v, productCategory: '', productName: '' })} />
        </LabelRow>
        {/* Scoped by the standard, as in FORM-I's "Indian Standard Wise" product details */}
        {data.indianStandard && <>
          <LabelRow label="Product Category" required>
            <Select value={data.productCategory} placeholder="Select Product Category" options={productsForStandard(data.indianStandard)}
              onChange={v => updateSection('testRequest', { ...data, productCategory: v, productName: '' })} />
          </LabelRow>
          <LabelRow label="Product Name" required>
            <Select value={data.productName} placeholder="Select Product Name" options={data.productCategory ? [data.productCategory] : []} onChange={v => set('productName', v)} />
          </LabelRow>
        </>}
      </div>
    </div>

    <div className="card">
      <div className="section-header">Brand Details</div>
      <table className="w-full text-sm">
        <thead><tr className="bg-primary text-white"><th className="px-4 py-3 w-16 text-left">S.No</th><th /><th /><th /></tr></thead>
        <tbody>
          {brands.map((b, i) => (
            <tr key={i} className="border-t border-border">
              <td className="px-4 py-2 text-gray-500">{i + 1}</td>
              <td className="px-4 py-2 text-gray-700">{i === 0 ? 'Lead Brand (Which is to be tested)' : 'Series Brand'}{i === 0 && <span className="required"> *</span>}</td>
              <td className="px-4 py-2">
                <input className="input" value={b} placeholder="Enter Brand Name" disabled={isSubmitted}
                  onChange={e => setBrands(brands.map((x, j) => j === i ? e.target.value : x))} />
              </td>
              <td className="px-4 py-2">
                {!isSubmitted && (i === 0
                  ? <button type="button" onClick={() => setBrands([...brands, ''])} className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Add Row</button>
                  : <button type="button" onClick={() => setBrands(brands.filter((_, j) => j !== i))} className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700">Delete</button>)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div className="card overflow-x-auto">
      <div className="px-6 py-4 font-semibold text-gray-900">In case of multiple model(s), add separately.</div>
      <table className="w-full text-sm min-w-[900px]">
        <thead>
          <tr className="bg-primary text-white text-xs uppercase text-left">
            {['S.No', 'Model', 'Model Type (Lead/Series)', 'Brand Name', 'Rating', 'Quantity (Mandatory for Lead Model)', 'Serial Number (In case of multiple sample unit, kindly use comma)', 'Action']
              .map(h => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {models.map((m, i) => (
            <tr key={i} className="border-t border-border">
              <td className="px-3 py-2 text-gray-500">{i + 1}</td>
              <td className={cell}><input className="input" value={m.model || ''} onChange={e => setModel(i, 'model', e.target.value)} disabled={isSubmitted} /></td>
              <td className={cell}><Select value={m.type} placeholder="Select" options={['Lead', 'Series']} onChange={v => setModel(i, 'type', v)} /></td>
              <td className={cell}>
                {m.brands?.length > 0 && <div className="text-gray-800 mb-1">{m.brands.join(', ')}</div>}
                {!isSubmitted && <button type="button" onClick={() => setMapFor(i)} className="text-blue-600 underline whitespace-nowrap">Add Brand</button>}
              </td>
              <td className={cell}><input className="input" value={m.rating || ''} onChange={e => setModel(i, 'rating', e.target.value)} disabled={isSubmitted} /></td>
              <td className={cell}><input className="input" value={m.quantity || ''} onChange={e => setModel(i, 'quantity', e.target.value)} disabled={isSubmitted} /></td>
              <td className={cell}><input className="input" value={m.serials || ''} onChange={e => setModel(i, 'serials', e.target.value)} disabled={isSubmitted} /></td>
              <td className={cell}>
                {!isSubmitted && models.length > 1 &&
                  <button type="button" onClick={() => set('models', models.filter((_, j) => j !== i))} className="px-3 py-2 rounded bg-red-600 text-white hover:bg-red-700">Delete</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {mapFor !== null && <MapBrands brands={brandList} mapped={(models[mapFor].brands || []).filter(b => brandList.includes(b))}
      onMap={list => { setModel(mapFor, 'brands', list); setMapFor(null); }} onClose={() => setMapFor(null)} />}
    {!isSubmitted && <button type="button" onClick={() => set('models', [...models, {}])} className="btn-primary px-6 py-2.5 rounded-full">Add more</button>}
    </div>
  );
}
