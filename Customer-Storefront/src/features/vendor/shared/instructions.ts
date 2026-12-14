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
 * Upload criteria per document type. Kept as whole lists per language because
 * the Spanish lists are not item-for-item translations of the English ones.
 */
export const DOCUMENT_INSTRUCTIONS: Record<Language, Record<InstructionTopic, Instructions>> = {
  en: {
    identity_doc: {
      heading: 'Identity uploading instructions',
      items: [
        'Show a full document page, or in case of national identity card, both sides of the card',
        'Be a valid (not expired, revoked or closed), government-issued identity document that is distributed and recognized by the country where you are a citizen or resident',
        'Be in color (black and white is not accepted)',
        'For multi-page files (both sides of the ID), if the screen does not ask for separate front and back image uploads, be sure to merge the images onto one file upload',
        'Details on the document should match given details in this verification process, including date of birth (if applicable)',
        'Have a signature',
        'If submitting a passport, be sure it has your signature',
      ],
    },
    bank_or_credit: {
      heading: 'Bank account or credit card statement criteria',
      items: [
        'Must match the name of the business or point of contact provided during registration',
        'Must contain business address and show customer transactions',
        'Must be dated within the last 180 days',
        'Be in color (black and white is not accepted)',
        'Must show transaction activity, but you can black out or hide the transaction amount',
        'If the bank account is in the name of your business, the bank account name on the document must be the name of your business. However, if you have a sole proprietorship, the bank account name on the document must be the sole proprietor’s name',
        'Bank logo, bank account number, business address, business name or point of contact (name of person to contact on behalf of the business), and bank account holder name must be clearly visible',
      ],
    },
    certificate: {
      heading: 'Certificate of public registry criteria',
      items: [
        'Must match the legal name of the business provided during registration',
        'The document should be authentic and unaltered',
        'The Tax Identification Number (TIN) on the certificate must match the Tax Identification Number (TIN) provided during registration',
        'The name of the legal representative or person with power of attorney must match the point of contact provided during verification',
        'The names of all the officers and directors should be fully listed',
        'The image must be in color and show the full document page (black and white is not accepted)',
        'The legal entity must be active and in force',
        'Must have been issued within the last 90 days',
      ],
    },
    license: {
      heading: 'Business licenses criteria',
      items: [
        'The name of the legal entity should match the name provided during registration',
        'The name of the legal representative or beneficiary owner should match the name on the identity document',
        'The address should match the business address provided during registration',
        'Must be valid for at least 45 days from the time of registration',
        'Must not be revoked or closed by the local government',
        'Business name, details and purpose must be visible',
      ],
    },
    bill: {
      heading: 'Proof of address criteria',
      items: [
        'Name and address must be visible',
        'Could be a water, electricity, gas, internet, telecom bill issued by a utility company.  A mobile phone bill can be used only in the case of Individuals, not Legal Entites',
        'If a utility bill for the given address is not under your name or that of the legal entity or store name, provide a utility bill associated to the address used to register, and any other supporting documents that prove you are operating from that address, even if the bill is not under your name or that of the legal entity or store name',
        'Must be issued within the last 180 days',
      ],
    },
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
        'Do not provide a bank passbook (except in India)',
        'Document must have been issued within the past 180 days',
        'Be in one of the following languages: English, Spanish or Hindi.  If it is not in one of these languages, provide a certified translation of your document into one of these supported languages',
        'Be in one of these formats: *.gif, *.png, *.jpg, *.jpeg and *.pdf. Do not include special characters in the file name (examples: $, &, or #)',
        'Upload a maximum of 5 files per section, with each file being less than 5MB in size',
        `Press the symbols ${ALERT_ICON_TOKEN} further below to see specific criteria required for each of the document types to be uploaded`,
      ],
    },
  },
  es: {
    identity_doc: {
      heading: 'Instrucciones para cargar la identificación',
      items: [
        'Mostrar una página de documento completa, o en caso de tarjeta de identidad nacional, ambos lados de la tarjeta',
        'Ser un documento de identidad válido (no vencido, revocado o cerrado) emitido por el gobierno, distribuido y reconocido por el país donde usted es ciudadano o residente',
        'Estar a color (blanco y negro no es aceptado)',
        'Para archivos de varias páginas (ambos lados de la identificación), si la pantalla no solicita cargas separadas de imágenes frontal y posterior, asegúrese de fusionar las imágenes en un solo archivo de carga',
        'Los detalles en el documento deben coincidir con los detalles dados en este proceso de verificación, incluyendo la fecha de nacimiento (si corresponde)',
        'Tener una firma',
        'Si presenta un pasaporte, asegúrese de que tenga su firma',
      ],
    },
    bank_or_credit: {
      heading: 'Criterios del estado de cuenta bancaria o de tarjeta de crédito',
      items: [
        'Debe coincidir con el nombre del negocio o punto de contacto proporcionado durante el registro',
        'Debe contener la dirección del negocio y mostrar transacciones de clientes',
        'Debe estar fechado dentro de los últimos 180 días',
        'Estar a color (blanco y negro no es aceptado)',
        'Debe mostrar actividad de transacciones, pero puede ocultar o enmascarar el monto de la transacción',
        'Si la cuenta bancaria está a nombre de su negocio, el nombre de la cuenta bancaria en el documento debe ser el nombre de su negocio. Sin embargo, si tiene una empresa unipersonal, el nombre de la cuenta bancaria en el documento debe ser el nombre del propietario único',
        'El logotipo del banco, el número de cuenta bancaria, la dirección del negocio, el nombre del negocio o punto de contacto (nombre de la persona de contacto en representación del negocio) y el nombre del titular de la cuenta bancaria deben ser claramente visibles',
      ],
    },
    certificate: {
      heading: 'Criterios del certificado del registro público',
      items: [
        'Debe coincidir con el nombre legal del negocio proporcionado durante el registro',
        'El documento debe ser auténtico y sin alteraciones',
        'El Número de Identificación Fiscal (TIN) en el certificado debe coincidir con el Número de Identificación Fiscal (TIN) proporcionado durante el registro',
        'El nombre del representante legal o la persona con poder notarial debe coincidir con el punto de contacto proporcionado durante la verificación',
        'Los nombres de todos los oficiales y directores deben estar completamente listados',
        'La imagen debe estar a color y mostrar la página completa del documento (blanco y negro no es aceptado)',
        'La entidad legal debe estar activa y en vigor',
        'Debe haber sido emitido en los últimos 90 días',
      ],
    },
    license: {
      heading: 'Criterios de licencias comerciales',
      items: [
        'El nombre de la entidad legal debe coincidir con el nombre proporcionado durante el registro',
        'El nombre del representante legal o propietario beneficiario debe coincidir con el nombre en el documento de identidad',
        'La dirección debe coincidir con la dirección comercial proporcionada durante el registro',
        'Debe ser válida por al menos 45 días desde el momento del registro',
        'No debe estar revocada o cerrada por el gobierno local',
        'El nombre del negocio, los detalles y el propósito deben ser visibles',
      ],
    },
    bill: {
      heading: 'Criterios de comprobante de dirección',
      items: [
        'El nombre y la dirección deben ser visibles',
        'El documento debe ser auténtico y sin alteraciones',
        'Puede ser una factura de agua, electricidad, gas, internet o telecomunicaciones emitida por una compañía de servicios públicos. Una factura de teléfono móvil solo puede ser utilizada en el caso de individuos, no de entidades legales',
        'Si una factura de servicios públicos para la dirección dada no está a su nombre o al nombre de la entidad legal o nombre de la tienda, proporcione una factura de servicios públicos asociada a la dirección utilizada para el registro, y cualquier otro documento de apoyo que pruebe que está operando desde esa dirección, incluso si la factura no está a su nombre o al nombre de la entidad legal o nombre de la tienda',
        'Debe haber sido emitido en los últimos 180 días',
      ],
    },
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
        'No proporcione una libreta bancaria (excepto en India)',
        'El documento debe haber sido emitido en los últimos 180 días',
        'Debe estar en uno de estos formatos: *.gif, *.png, *.jpg, *.jpeg, *.pdf, y docx. No incluya caracteres especiales en el nombre del archivo (ejemplos: $, &, o #)',
        'Debe estar en uno de los siguientes idiomas: inglés, español o hindi. Si no está en uno de estos idiomas, proporcione una traducción certificada de su documento en uno de estos idiomas admitidos',
        'Suba un máximo de 5 archivos por sección, cada archivo no debe ser mayor de 5 MB',
        `Presione los símbolos ${ALERT_ICON_TOKEN} más abajo para ver los criterios específicos requeridos para cada tipo de documento a cargar`,
      ],
    },
  },
};
