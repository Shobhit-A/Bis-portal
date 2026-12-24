import ProductTesting from './ProductTesting';
import ModelBrandMapping from './ModelBrandMapping';
import BrandDetails from './BrandDetails';
import ManagementDetails from './ManagementDetails';
import ContactPerson from './ContactPerson';
import AirSignatory from './AirSignatory';

// Product, brand, management, contact and AIR on one tab, like the "FORM-I" sheet of the CRS Excel.
// Composes the existing section components, as RegistrationDetails does.
const SECTIONS = [ProductTesting, ModelBrandMapping, BrandDetails, ManagementDetails, ContactPerson, AirSignatory];

FormI.isComplete = (formData, getDocForField) =>
  SECTIONS.flatMap(S => S.isComplete?.(formData, getDocForField) || []);

export default function FormI(props) {
  return (
    <div className="space-y-6">
      {SECTIONS.map((S, i) => <S key={i} {...props} />)}
    </div>
  );
}
