import type { Language } from '@/i18n/config';
import type { VendorDocumentType } from './types';

/** Which criteria a dialog shows: one document type, or the rules for every upload. */
export type InstructionTopic = VendorDocumentType | 'general';

/** Placeholder in an item for the small alert icon that opens the per-type criteria. */
export const ALERT_ICON_TOKEN = '{alert-icon}';

interface Instructions {
  heading: string;
  items: string[];
}

/**
 * The rules for every upload. Kept as whole lists per language because
 * the Spanish list is not an item-for-item translation of the English one.
 */
export const DOCUMENT_INSTRUCTIONS: Record<Language, Record<'general', Instructions>> = {
  en: {
    general: {
      heading: 'All documents to be uploaded must meet the following criteria',
      items: [
        'Be valid (not expired, revoked, or closed), authentic, and unaltered',
        'Be high-quality, easily legible, in color, and unobstructed (not angled, blurry, or cropped)',
        'Show the full page',
        'Not be a screenshot',
        'Display matching information (such as your ID number or name) that you use to register',
        'Be scanned images, or a photo taken from your mobile device’s camera (no screenshots)',
        'Display the full document (front and back, if applicable)',
        'For additional documents, the name of the company or point of contact mentioned on the statement or document should either match the business name or point of contact name provided during registration',
        'You may hide account number and monetary amounts, but the rest of the document must be visible and remain intact',
        'Document must not be password-protected',
        'Do not provide a photo of your credit card or debit card',
        'Do not provide a bank letter acknowledging an account opening',
        'Document must have been issued within the past 180 days',
        'Be in one of the following languages: English, Spanish or Hindi.  If it is not in one of these languages, provide a certified translation of your document into one of these supported languages',
        'Be in one of these formats: *.gif, *.png, *.jpg, *.jpeg and *.pdf. Do not include special characters in the file name (examples: $, &, or #)',
        'Upload a maximum of 5 files per section, with each file being 10 MB or less in size',
        `Press the symbols ${ALERT_ICON_TOKEN} further below to see specific criteria required for each of the document types to be uploaded`,
      ],
    },
  },
  es: {
    general: {
      heading: 'Todos los documentos que se carguen deben cumplir con los siguientes criterios',
      items: [
        'Ser válidos (no vencidos, revocados o cerrados), auténticos y sin alteraciones',
        'Ser de alta calidad, fácilmente legibles, a color y sin obstrucciones (no inclinados, borrosos o recortados)',
        'Mostrar la página completa',
        'No ser una captura de pantalla',
        'Mostrar información coincidente (como su número de identificación o nombre) que use para registrarse',
        'Ser imágenes escaneadas o una foto tomada con la cámara de su dispositivo móvil (no capturas de pantalla)',
        'Mostrar el documento completo (frontal y posterior, si corresponde)',
        'Para documentos adicionales, el nombre de la empresa o punto de contacto mencionado en el estado de cuenta o documento debe coincidir con el nombre de la empresa o del punto de contacto proporcionado durante el registro',
        'Puede ocultar el número de cuenta y las cantidades monetarias, pero el resto del documento debe ser visible y permanecer intacto',
        'El documento no debe estar protegido con contraseña',
        'No proporcione una foto de su tarjeta de crédito o débito',
        'No proporcione una carta del banco reconociendo la apertura de una cuenta',
        'El documento debe haber sido emitido en los últimos 180 días',
        'Debe estar en uno de estos formatos: *.gif, *.png, *.jpg, *.jpeg, *.pdf, y docx. No incluya caracteres especiales en el nombre del archivo (ejemplos: $, &, o #)',
        'Debe estar en uno de los siguientes idiomas: inglés, español o hindi. Si no está en uno de estos idiomas, proporcione una traducción certificada de su documento en uno de estos idiomas admitidos',
        'Suba un máximo de 5 archivos por sección, cada archivo no debe ser mayor de 10 MB',
        `Presione los símbolos ${ALERT_ICON_TOKEN} más abajo para ver los criterios específicos requeridos para cada tipo de documento a cargar`,
      ],
    },
  },
};

const CLEAR_COPY = 'Be a clear, colour scan or photo of the original, with all four corners visible (no screenshots)';
const FORMATS = 'Be a PDF, JPG or PNG file of 10 MB or less';

/** What each Indian paper must show. English only; the general rules above apply too. */
export const INDIA_DOCUMENT_INSTRUCTIONS: Record<VendorDocumentType, Instructions> = {
  drug_licence: {
    heading: 'Drug licence criteria',
    items: [
      'Form 20/21 (retail), 20A/21A (restricted) or 20B/21B (wholesale) issued by the State Drug Control Department',
      'Must be valid (not expired, suspended or cancelled); upload every page, front and back',
      'The name and address must match the store details given in this application',
      'The licence number and the name of the competent person or registered pharmacist must be visible',
      CLEAR_COPY,
      FORMATS,
    ],
  },
  pharmacist_registration: {
    heading: 'Registered pharmacist certificate criteria',
    items: [
      'Registration certificate of the pharmacist named on the drug licence, from the State Pharmacy Council',
      'The registration number and the name must be clearly visible',
      'Must be valid and current',
      CLEAR_COPY,
      FORMATS,
    ],
  },
  gst_certificate: {
    heading: 'GST registration certificate criteria',
    items: [
      'GST registration certificate (Form GST REG-06); upload all 3 pages',
      'The GSTIN, the legal name and the address of the business must be visible',
      'The registration must be active',
      FORMATS,
    ],
  },
  pan_card: {
    heading: 'PAN card criteria',
    items: [
      'PAN card of the owner or the business',
      'The name and the PAN number must be clearly visible and match this application',
      CLEAR_COPY,
      FORMATS,
    ],
  },
  aadhaar_card: {
    heading: 'Aadhaar card criteria',
    items: [
      'Upload both the front and the back of the Aadhaar card (or a masked Aadhaar)',
      'The name must match this application',
      CLEAR_COPY,
      FORMATS,
    ],
  },
  passport_photo: {
    heading: 'Photograph criteria',
    items: [
      'A recent passport-size colour photograph of the owner or authorised person',
      'The face must be clearly visible, without sunglasses or a cap',
      'Be a JPG or PNG file of 10 MB or less',
    ],
  },
  cancelled_cheque: {
    heading: 'Cancelled cheque or bank statement criteria',
    items: [
      'A cheque with the word CANCELLED written across it, or a bank statement of the last 3 months',
      'The account holder name, the account number and the IFSC code must be visible and match the bank details in this application',
      CLEAR_COPY,
      FORMATS,
    ],
  },
  shop_establishment: {
    heading: 'Shop and establishment or trade licence criteria',
    items: [
      'Shop and Establishment certificate or the trade licence issued by the local authority',
      'The name and address of the store must be visible, and the licence must be valid',
      FORMATS,
    ],
  },
  address_proof: {
    heading: 'Shop address proof criteria',
    items: [
      'An electricity, water or telephone bill, or a rent or ownership agreement for the shop',
      'The address must match the store address in this application',
      'A bill must have been issued within the last 3 months',
      FORMATS,
    ],
  },
};
