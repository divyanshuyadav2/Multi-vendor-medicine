'use client';

import Image from 'next/image';
import { DialogShell } from '@/components/ui/dialog-shell';
import { useI18n } from '@/i18n/i18n-provider';
import { ALERT_ICON_TOKEN, DOCUMENT_INSTRUCTIONS, INDIA_DOCUMENT_INSTRUCTIONS, type InstructionTopic } from '../instructions';

interface InstructionsDialogProps {
  topic: InstructionTopic;
  onClose: () => void;
}

/** Upload criteria popup (600x270), loaded the first time one is opened. */
export default function InstructionsDialog({ topic, onClose }: InstructionsDialogProps) {
  const { t, language } = useI18n();
  const content = topic === 'general' ? DOCUMENT_INSTRUCTIONS[language].general : INDIA_DOCUMENT_INSTRUCTIONS[topic];

  return (
    <DialogShell
      open
      onClose={onClose}
      label={content.heading}
      className="fixed inset-0 m-auto h-[270px] w-[600px] max-w-[80vw] rounded-[4px] text-black/87 shadow-[0_11px_15px_-7px_rgba(0,0,0,0.2),0_24px_38px_3px_rgba(0,0,0,0.14),0_9px_46px_8px_rgba(0,0,0,0.12)] backdrop:bg-black/32"
    >
      <div className="relative border-b border-[#8a8c8f] bg-linear-to-b from-[#f7f8fa] to-[#e7e9ec] pt-1 pr-[50px] pl-3">
        {/* The general rules use a smaller <h3>, the per-type criteria an <h2>. */}
        {topic === 'general' ? (
          <h3 className="mb-4 text-base leading-7">{content.heading}</h3>
        ) : (
          <h2 className="mb-4 text-xl leading-8 font-medium">{content.heading}</h2>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="absolute top-2.5 right-2.5 cursor-pointer border-2 border-black bg-transparent px-1.5 text-xl leading-6"
        >
          X
        </button>
      </div>
      <div className="max-h-[200px] overflow-y-auto px-[15px]">
        <ul className="m-1.5 list-disc pb-[50px] text-sm leading-7">
          {content.items.map((item) => {
            const [before, after] = item.split(ALERT_ICON_TOKEN);
            return (
              <li key={item}>
                {after === undefined ? (
                  item
                ) : (
                  <>
                    {before}
                    <Image src="/images/vendor/small-alert.png" alt="" width={30} height={30} className="inline-block align-middle" />
                    {after}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </DialogShell>
  );
}
