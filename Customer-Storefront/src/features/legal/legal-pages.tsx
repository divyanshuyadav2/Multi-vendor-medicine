import { PRIVACY_POLICY_HTML } from './privacy-policy-content';

/** Paragraph spacing for the copied legal HTML (Angular: global p styles + .box). */
const proseClass = 'text-[15px] leading-relaxed text-body [&_a]:text-link [&_a]:underline [&_b]:font-semibold [&_b]:text-ink [&_p]:mb-3';

/** /privacy-policy (Angular: PrivacyPolicyComponent). Public. */
export function PrivacyPolicyView() {
  return (
    <section className="bs-container py-8 max-sm:py-5">
      <h1 className="mb-5 text-center text-[22px] font-bold text-ink">PRIVACY POLICY</h1>
      <div
        className={`rounded-lg border border-[#e2e2e2] px-5 py-4 shadow-[0_2px_2px_1px_#00000026] max-sm:px-4 ${proseClass}`}
        // Static policy text from this repository (not user or API content).
        dangerouslySetInnerHTML={{ __html: PRIVACY_POLICY_HTML }}
      />
    </section>
  );
}

/**
 * /terms-use (Angular: TermUseComponent). Angular shows this placeholder text
 * too; replace it when the business provides the real terms.
 * @i18n-self-translated
 */
export function TermsOfUseView() {
  return (
    <section className="bs-container min-h-[400px] py-8 max-sm:py-5">
      <h1 className="mb-5 text-center text-[22px] font-bold text-ink">Terms of Use</h1>
      <p className={proseClass}>
        <b>Lorem Ipsum</b> is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry&apos;s standard dummy text ever
        since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries,
        but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets
        containing Lorem Ipsum passages, and more recently with desktop publishing software like Aldus PageMaker including versions of Lorem Ipsum.
      </p>
    </section>
  );
}
