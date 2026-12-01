/** Convierte valor de API/Date a dd/mm/aaaa para mostrar */
export function formatDate(value) {
  if (value === null || value === undefined || value === '') return '—';
  const raw = String(value).trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;

  const d = value instanceof Date ? value : new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

/** Convierte valor de API a yyyy-mm-dd para <input type="date"> */
export function toInputDate(value) {
  if (value === null || value === undefined || value === '') return '';
  const raw = String(value).trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const d = value instanceof Date ? value : new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${year}-${month}-${day}`;
}

/** Hoy en yyyy-mm-dd (para inputs) */
export function todayInputDate() {
  return toInputDate(new Date());
}
