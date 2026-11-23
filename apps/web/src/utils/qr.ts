import { toQR } from './toqr.js';

export interface QrSvgOptions {
  size?: number;
  fgColor?: string;
  bgColor?: string;
  padding?: number;
}

export function getQrMatrix(content: string): { dim: number; data: boolean[][] } {
  try {
    const raw = toQR(content);
    const dim = Math.round(Math.sqrt(raw.length));
    const data: boolean[][] = [];
    for (let r = 0; r < dim; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < dim; c++) {
        row.push(raw[r * dim + c] === 1);
      }
      data.push(row);
    }
    return { dim, data };
  } catch (err) {
    console.error('QR code generation error:', err);
    return { dim: 0, data: [] };
  }
}

export function generateQrSvgPath(content: string): { dim: number; path: string } {
  const { dim, data } = getQrMatrix(content);
  if (dim === 0) return { dim: 0, path: '' };

  let path = '';
  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      if (data[r][c]) {
        path += `M${c},${r}h1v1h-1z `;
      }
    }
  }
  return { dim, path };
}

export function generateUpiUri(params: {
  vpa?: string;
  merchantName?: string;
  amount: number;
  orderId: string;
  note?: string;
}): string {
  const vpa = params.vpa || 'rebuildup.medical@icici';
  const name = encodeURIComponent(params.merchantName || 'REBUILD UP MEDICAL');
  const amount = params.amount.toFixed(2);
  const note = encodeURIComponent(params.note || `Order ${params.orderId}`);
  return `upi://pay?pa=${vpa}&pn=${name}&am=${amount}&cu=INR&tn=${note}&tr=${params.orderId}`;
}
