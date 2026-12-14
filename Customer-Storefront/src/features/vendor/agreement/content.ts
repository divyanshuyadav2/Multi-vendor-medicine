import type { Language } from '@/i18n/config';

/**
 * CureMedz & Vendor Business Relationship Agreement, in both languages.
 * DRAFT wording based on how the marketplace works; it must be reviewed by
 * CureMedz's legal team before it is relied on. Kept here (not in es.json)
 * because it is long-form legal text, not interface strings.
 * @i18n-self-translated
 */
export interface AgreementSection {
  id: string;
  title: string;
  paragraphs: string[];
  points?: string[];
}

export interface AgreementContent {
  title: string;
  intro: string;
  updated: string;
  sections: AgreementSection[];
  closing: string;
}

const en: AgreementContent = {
  title: 'CureMedz and Vendor Business Relationship Agreement',
  intro:
    'These terms govern the relationship between CureMedz ("CureMedz", "we", "us") and every business that registers to sell on the CureMedz marketplace ("Vendor", "you"). By ticking the agreement box during vendor sign-up and submitting your application, you accept these terms on behalf of your business.',
  updated: 'Last updated: November 2026',
  sections: [
    {
      id: 'registration',
      title: 'Registration and Account',
      paragraphs: [
        'By registering as a vendor you agree to provide accurate and complete information about yourself and your business, and to keep it up to date. You are responsible for maintaining the confidentiality of your account and password, and for all activity that happens under your account.',
      ],
      points: [
        'The legal business name you register must be your own and may not already be in use by another vendor.',
        'One person may only act for a business they are authorised to represent.',
        'Tell us straight away if you suspect someone else is using your account.',
      ],
    },
    {
      id: 'verification',
      title: 'Verification of Your Business',
      paragraphs: [
        'Before your store is approved we verify the business and its representative. You agree to upload genuine, current and legible documents, and to provide new ones if we ask.',
      ],
      points: [
        'A valid Drug Licence (Form 20/21, 20A/21A or 20B/21B) and the State Pharmacy Council registration of the registered pharmacist.',
        'The GST registration certificate and the PAN card of the business or its owner.',
        'The Aadhaar card and a passport-size photograph of the representative or point of contact.',
        'A cancelled cheque or a recent bank statement of the account you register for payouts.',
        'Where available, a Shop & Establishment or trade licence and proof of the shop address.',
      ],
    },
    {
      id: 'listings',
      title: 'Product Listings',
      paragraphs: [
        'As a vendor you are responsible for creating accurate and appealing product listings. You must provide clear descriptions, correct pricing, available stock and genuine images for each product, and keep them current.',
        'You may not list prohibited, illegal, counterfeit or unsafe items, or items you do not have the right to sell. CureMedz may edit, hide or remove listings that break these terms.',
      ],
    },
    {
      id: 'pricing',
      title: 'Pricing, Fees and Payments',
      paragraphs: [
        'You set the prices of your products, including any discounts and promotions you offer. Customers pay through CureMedz, and card payments are processed securely by our payment provider.',
        'CureMedz pays the amounts owed to you, less any applicable commissions or fees agreed in your seller plan, to the bank account you registered. You are responsible for making sure your bank details are correct.',
      ],
    },
    {
      id: 'fulfillment',
      title: 'Order Fulfillment',
      paragraphs: [
        'You agree to fulfil orders promptly and accurately. This includes packaging products securely, providing tracking information, and resolving any issues with orders in a timely manner.',
      ],
      points: [
        'Delivery orders must be shipped within the handling time shown on your listing.',
        'Self-pickup orders must be ready at your store on the date and time the customer chose.',
        'Recurring orders must be fulfilled on each scheduled date until the customer skips or cancels them.',
      ],
    },
    {
      id: 'returns',
      title: 'Cancellations, Returns and Refunds',
      paragraphs: [
        'You agree to honour customer cancellations made before an order ships, and to accept returns of items that are damaged, defective or not as described. Refunds are issued through CureMedz to the customer’s original payment method.',
      ],
    },
    {
      id: 'reviews',
      title: 'Customer Reviews and Store Followers',
      paragraphs: [
        'Customers who bought and received a product may review it and give feedback on your store. You may not post, buy or pressure customers into reviews, or offer anything in exchange for a positive review.',
        'Customers can follow your store to be notified about your new products and offers. You may only contact customers through CureMedz and only about their orders or your store.',
      ],
    },
    {
      id: 'taxes',
      title: 'Taxes',
      paragraphs: [
        'You are responsible for the taxes that apply to your sales and for the tax information you give us. CureMedz may collect or report taxes where the law requires it.',
      ],
    },
    {
      id: 'privacy',
      title: 'Customer Data and Privacy',
      paragraphs: [
        'You may use customer information you receive through CureMedz only to fulfil and support their orders. You must keep it secure, may not sell or share it, and must delete it when it is no longer needed for that purpose.',
      ],
    },
    {
      id: 'intellectual-property',
      title: 'Intellectual Property',
      paragraphs: [
        'You keep ownership of your brand, product images and content, and you give CureMedz permission to display them on the marketplace and in its promotions. You confirm you have the rights to everything you upload.',
      ],
    },
    {
      id: 'termination',
      title: 'Suspension and Termination',
      paragraphs: [
        'CureMedz may suspend or close a vendor account that breaks these terms, provides false information, or harms customers or the marketplace. You may close your store at any time once your open orders, returns and payments are settled.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to These Terms',
      paragraphs: [
        'We may update these terms from time to time. We will let you know about important changes before they take effect; continuing to sell on CureMedz after that means you accept the updated terms.',
      ],
    },
  ],
  closing: 'Questions about this agreement? Contact the CureMedz vendor support team through the Help Center.',
};

const es: AgreementContent = {
  title: 'Acuerdo de Relación Comercial entre CureMedz y el Vendedor',
  intro:
    'Estos términos rigen la relación entre CureMedz ("CureMedz", "nosotros") y toda empresa que se registre para vender en el mercado de CureMedz ("Vendedor", "usted"). Al marcar la casilla del acuerdo durante el registro de vendedor y enviar su solicitud, usted acepta estos términos en nombre de su empresa.',
  updated: 'Última actualización: noviembre de 2026',
  sections: [
    {
      id: 'registration',
      title: 'Registro y cuenta',
      paragraphs: [
        'Al registrarse como vendedor, usted se compromete a proporcionar información precisa y completa sobre usted y su empresa, y a mantenerla actualizada. Usted es responsable de mantener la confidencialidad de su cuenta y contraseña, y de toda la actividad que ocurra en su cuenta.',
      ],
      points: [
        'El nombre legal de la empresa que registre debe ser propio y no puede estar en uso por otro vendedor.',
        'Una persona solo puede actuar en nombre de una empresa que esté autorizada a representar.',
        'Avísenos de inmediato si sospecha que otra persona está usando su cuenta.',
      ],
    },
    {
      id: 'verification',
      title: 'Verificación de su empresa',
      paragraphs: [
        'Antes de aprobar su tienda verificamos la empresa y a su representante. Usted se compromete a subir documentos auténticos, vigentes y legibles, y a proporcionar otros nuevos si se los solicitamos.',
      ],
      points: [
        'Una licencia de medicamentos vigente (Formulario 20/21, 20A/21A o 20B/21B) y el registro del farmacéutico ante el Consejo Estatal de Farmacia.',
        'El certificado de registro del GST y la tarjeta PAN de la empresa o de su propietario.',
        'La tarjeta Aadhaar y una fotografía tamaño pasaporte del representante o punto de contacto.',
        'Un cheque cancelado o un estado de cuenta bancario reciente de la cuenta que registre para los pagos.',
        'Si los tiene, una licencia de establecimiento comercial o licencia de comercio y un comprobante de la dirección de la tienda.',
      ],
    },
    {
      id: 'listings',
      title: 'Publicación de productos',
      paragraphs: [
        'Como vendedor, usted es responsable de crear publicaciones de productos precisas y atractivas. Debe proporcionar descripciones claras, precios correctos, existencias disponibles e imágenes auténticas de cada producto, y mantenerlas actualizadas.',
        'No puede publicar artículos prohibidos, ilegales, falsificados o peligrosos, ni artículos que no tenga derecho a vender. CureMedz puede editar, ocultar o eliminar publicaciones que incumplan estos términos.',
      ],
    },
    {
      id: 'pricing',
      title: 'Precios, comisiones y pagos',
      paragraphs: [
        'Usted fija los precios de sus productos, incluidos los descuentos y promociones que ofrezca. Los clientes pagan a través de CureMedz, y los pagos con tarjeta los procesa de forma segura nuestro proveedor de pagos.',
        'CureMedz le paga los importes que le corresponden, descontando las comisiones o tarifas acordadas en su plan de vendedor, en la cuenta bancaria que registró. Usted es responsable de que sus datos bancarios sean correctos.',
      ],
    },
    {
      id: 'fulfillment',
      title: 'Cumplimiento de pedidos',
      paragraphs: [
        'Usted se compromete a cumplir los pedidos de forma rápida y precisa. Esto incluye embalar los productos de forma segura, proporcionar información de seguimiento y resolver a tiempo cualquier problema con los pedidos.',
      ],
      points: [
        'Los pedidos con entrega a domicilio deben enviarse dentro del tiempo de preparación indicado en su publicación.',
        'Los pedidos para retirar en tienda deben estar listos en la fecha y hora que eligió el cliente.',
        'Los pedidos recurrentes deben cumplirse en cada fecha programada hasta que el cliente los omita o cancele.',
      ],
    },
    {
      id: 'returns',
      title: 'Cancelaciones, devoluciones y reembolsos',
      paragraphs: [
        'Usted se compromete a respetar las cancelaciones de los clientes realizadas antes del envío del pedido y a aceptar devoluciones de artículos dañados, defectuosos o que no coincidan con la descripción. Los reembolsos se emiten a través de CureMedz al método de pago original del cliente.',
      ],
    },
    {
      id: 'reviews',
      title: 'Reseñas de clientes y seguidores de la tienda',
      paragraphs: [
        'Los clientes que compraron y recibieron un producto pueden reseñarlo y opinar sobre su tienda. No puede publicar, comprar ni presionar a los clientes para obtener reseñas, ni ofrecer nada a cambio de una reseña positiva.',
        'Los clientes pueden seguir su tienda para recibir avisos de sus nuevos productos y ofertas. Solo puede contactar a los clientes a través de CureMedz y únicamente sobre sus pedidos o su tienda.',
      ],
    },
    {
      id: 'taxes',
      title: 'Impuestos',
      paragraphs: [
        'Usted es responsable de los impuestos aplicables a sus ventas y de la información fiscal que nos proporcione. CureMedz puede recaudar o declarar impuestos cuando la ley lo exija.',
      ],
    },
    {
      id: 'privacy',
      title: 'Datos de clientes y privacidad',
      paragraphs: [
        'Solo puede usar la información de los clientes que reciba a través de CureMedz para cumplir y atender sus pedidos. Debe mantenerla segura, no puede venderla ni compartirla, y debe eliminarla cuando ya no sea necesaria para ese fin.',
      ],
    },
    {
      id: 'intellectual-property',
      title: 'Propiedad intelectual',
      paragraphs: [
        'Usted conserva la propiedad de su marca, imágenes y contenido de productos, y autoriza a CureMedz a mostrarlos en el mercado y en sus promociones. Usted confirma que tiene los derechos de todo lo que sube.',
      ],
    },
    {
      id: 'termination',
      title: 'Suspensión y terminación',
      paragraphs: [
        'CureMedz puede suspender o cerrar una cuenta de vendedor que incumpla estos términos, proporcione información falsa o perjudique a los clientes o al mercado. Usted puede cerrar su tienda en cualquier momento una vez resueltos sus pedidos, devoluciones y pagos pendientes.',
      ],
    },
    {
      id: 'changes',
      title: 'Cambios en estos términos',
      paragraphs: [
        'Podemos actualizar estos términos periódicamente. Le avisaremos de los cambios importantes antes de que entren en vigor; seguir vendiendo en CureMedz después de esa fecha significa que acepta los términos actualizados.',
      ],
    },
  ],
  closing: '¿Tiene preguntas sobre este acuerdo? Contacte al equipo de soporte para vendedores de CureMedz a través del Centro de Ayuda.',
};

export const AGREEMENT_CONTENT: Record<Language, AgreementContent> = { en, es };

/** The downloadable copy of the agreement, per language (generated from the agreement page). */
export const AGREEMENT_PDF: Record<Language, string> = {
  en: '/docs/vendor-business-relationship-agreement.pdf',
  es: '/docs/vendor-business-relationship-agreement-es.pdf',
};
