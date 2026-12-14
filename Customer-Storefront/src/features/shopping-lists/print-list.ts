import { storageImageUrl } from '@/features/products/utils';
import type { ListItem } from './types';
import { itemNotes, itemPrice, money, titleCase } from './utils';

const escape = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const STYLES = `
* { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #333; padding: 24px; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 3px solid #f07906; padding-bottom: 12px; margin-bottom: 20px; }
.head img { height: 56px; width: auto; display: block; }
.title { display: flex; align-items: baseline; gap: 6px; font-size: 18px; font-weight: 700; color: #041e42; }
.title .sep { color: #ccc; } .title .name { color: #f07906; }
.date { font-size: 12px; color: #888; }
table { width: 100%; border-collapse: collapse; }
thead tr { background: #041e42; color: #fff; }
th { padding: 10px 8px; font-size: 12px; font-weight: 600; text-align: left; }
td { padding: 10px 8px; vertical-align: top; }
tbody tr { border-bottom: 1px solid #e4e4e4; }
tbody tr:nth-child(even) { background: #fafafa; }
.num, .qty { text-align: center; } .money { text-align: right; white-space: nowrap; }
.img { width: 60px; height: 60px; object-fit: contain; border: 1px solid #eee; border-radius: 4px; padding: 3px; }
.product { min-width: 240px; font-weight: 600; color: #041e42; }
.store { font-size: 12px; color: #555; }
.orig { color: #999; } .final { color: #b12704; font-weight: 700; }
.badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
.badge { padding: 1px 7px; border-radius: 10px; font-size: 10px; font-weight: 600; white-space: nowrap; border: 1px solid #c5cae9; background: #f0f4ff; color: #3949ab; }
.badge.low { background: #e8f5e9; color: #2e7d32; border-color: #a5d6a7; }
.badge.medium { background: #fff8e1; color: #f57f17; border-color: #ffe082; }
.badge.high { background: #fce4ec; color: #c62828; border-color: #ef9a9a; }
.comment { margin-top: 5px; font-size: 11px; font-weight: 400; color: #555; }
tfoot tr { background: #fff8f2; border-top: 2px solid #f5d9b8; }
tfoot td { font-size: 13px; } .total-label { text-align: right; font-weight: 700; } .total { text-align: right; font-size: 15px; font-weight: 800; color: #b12704; }
.foot { margin-top: 24px; text-align: center; font-size: 11px; color: #aaa; border-top: 1px solid #eee; padding-top: 12px; }
@media print { body { padding: 0; } @page { margin: 15mm; } }
`;

export interface PrintLabels {
  shoppingList: string;
  printed: string;
  image: string;
  product: string;
  store: string;
  original: string;
  price: string;
  qty: string;
  estimatedTotal: string;
  priority: string;
  need: string;
  has: string;
  translate: (text: string) => string;
}

function notesHtml(item: ListItem, labels: PrintLabels) {
  const notes = itemNotes(item);
  const badges = [
    notes.priority !== null &&
      `<span class="badge ${escape(notes.priority.toLowerCase())}">${escape(labels.priority)}: ${escape(labels.translate(notes.priority))}</span>`,
    notes.needs !== null && `<span class="badge">${escape(labels.need)}: <strong>${escape(notes.needs)}</strong></span>`,
    notes.has !== null && `<span class="badge">${escape(labels.has)}: <strong>${escape(notes.has)}</strong></span>`,
  ].filter(Boolean);
  return (
    (badges.length ? `<div class="badges">${badges.join('')}</div>` : '') +
    (notes.comment !== null ? `<div class="comment">&#128172; ${escape(notes.comment)}</div>` : '')
  );
}

/**
 * Opens a printable copy of the list in a new window and prints it once the
 * images have loaded (Angular: PrintListComponent.printDiv).
 */
export function printList(listName: string, items: ListItem[], labels: PrintLabels, language: string) {
  const date = new Date().toLocaleDateString(language === 'es' ? 'es-PA' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const name = escape(titleCase(listName) || labels.shoppingList);
  const total = items.reduce((sum, item) => sum + itemPrice(item).final, 0);
  const rows = items
    .map((item, i) => {
      const cost = itemPrice(item);
      const image = storageImageUrl(item.featured_image_name, item.featured_dir_name);
      return `<tr>
        <td class="num">${i + 1}</td>
        <td>${image ? `<img class="img" src="${escape(image)}" alt="" onerror="this.style.display='none'"/>` : ''}</td>
        <td class="product">${escape(item.product_name)}${notesHtml(item, labels)}</td>
        <td class="store">${escape(titleCase(item.store_name) || '-')}</td>
        <td class="money">${cost.hasDiscount ? `<s class="orig">${money(cost.original)}</s>` : money(cost.original)}</td>
        <td class="money final">${money(cost.final)}</td>
        <td class="qty">${escape(item.quantity || 1)}</td>
      </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html><html lang="${language}"><head><meta charset="utf-8"/><title>${name} – CureMedz</title><style>${STYLES}</style></head><body>
  <div class="head">
    <img src="${window.location.origin}/images/curemedz-logo.png" alt="Curemedz"/>
    <div class="title"><span>${escape(labels.shoppingList)}</span><span class="sep">&ndash;</span><span class="name">${name}</span></div>
    <div class="date">${escape(labels.printed)}: ${escape(date)}</div>
  </div>
  <table>
    <thead><tr>
      <th class="num" style="width:36px">#</th><th style="width:76px">${escape(labels.image)}</th><th>${escape(labels.product)}</th>
      <th style="width:110px">${escape(labels.store)}</th><th class="money" style="width:100px">${escape(labels.original)}</th>
      <th class="money" style="width:100px">${escape(labels.price)}</th><th class="qty" style="width:50px">${escape(labels.qty)}</th>
    </tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="5" class="total-label">${escape(labels.estimatedTotal)}</td><td class="total">${money(total)}</td><td></td></tr></tfoot>
  </table>
  <div class="foot">CureMedz &bull; ${escape(date)} &bull; curemedz.in</div>
</body></html>`;

  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  let printed = false;
  const print = () => {
    if (printed) return;
    printed = true;
    win.focus();
    win.print();
  };
  win.onload = print;
  window.setTimeout(print, 1500);
  return true;
}
