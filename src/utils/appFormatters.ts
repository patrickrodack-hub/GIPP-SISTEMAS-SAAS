export function safeText(value: any): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => safeText(item)).filter(Boolean).join(', ');
  if (typeof value === 'object') {
    if (typeof value.nome === 'string') return value.nome;
    if (typeof value.titulo === 'string') return value.titulo;
    if (typeof value.label === 'string') return value.label;
    if (typeof value.value === 'string' || typeof value.value === 'number') return String(value.value);
    if (typeof value.seconds === 'number') {
      try {
        return new Date(value.seconds * 1000).toLocaleDateString('pt-BR');
      } catch {
        return '';
      }
    }
    try {
      return JSON.stringify(value);
    } catch {
      return '';
    }
  }
  return String(value);
}

export function safeRender(value: any): string {
  return safeText(value);
}

function formatEmvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function stripDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .,-]/g, '')
    .trim();
}

export function generatePixPayload(
  chavePix: string,
  nomeRecebedor: string = 'IGREJA',
  cidade: string = 'SAO PAULO',
  valor?: number | string,
  txid: string = '***'
): string {
  const cleanKey = String(chavePix || '').trim();
  const cleanName = (stripDiacritics(nomeRecebedor || 'IGREJA') || 'IGREJA').slice(0, 25);
  const cleanCity = (stripDiacritics(cidade || 'BRASIL') || 'BRASIL').slice(0, 15);
  const cleanTxid = (String(txid || '***').replace(/[^A-Za-z0-9*]/g, '') || '***').slice(0, 25);

  const merchantAccount =
    formatEmvField('00', 'br.gov.bcb.pix') +
    formatEmvField('01', cleanKey);

  const numericAmount =
    valor !== undefined && valor !== null && valor !== '' ? Number(valor) : NaN;

  let payload =
    formatEmvField('00', '01') +
    formatEmvField('26', merchantAccount) +
    formatEmvField('52', '0000') +
    formatEmvField('53', '986');

  if (!Number.isNaN(numericAmount) && numericAmount > 0) {
    payload += formatEmvField('54', numericAmount.toFixed(2));
  }

  payload +=
    formatEmvField('58', 'BR') +
    formatEmvField('59', cleanName) +
    formatEmvField('60', cleanCity) +
    formatEmvField('62', formatEmvField('05', cleanTxid)) +
    '6304';

  return payload + crc16Ccitt(payload);
}
