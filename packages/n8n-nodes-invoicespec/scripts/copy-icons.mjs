import fs from 'node:fs';
import path from 'node:path';

const src = path.resolve('nodes/InvoiceSpec/invoicespec.svg');
const targets = [
  path.resolve('dist/nodes/InvoiceSpec/invoicespec.svg'),
  path.resolve('dist/credentials/invoicespec.svg'),
  path.resolve('credentials/invoicespec.svg'),
];

for (const dest of targets) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}
console.log('Copied invoicespec.svg to node & credential directories');
