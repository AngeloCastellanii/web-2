import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { proccess } from '../api';
import { useAuth } from '../AuthContext';
import { CONCEPT_EFFECT, PAYMENT_METHOD, PAYROLL_STATUS } from '../constants';
import { formatDate, todayInputDate } from '../date';

const statusLabel = {
  [PAYROLL_STATUS.DRAFT]: 'Borrador',
  [PAYROLL_STATUS.FINALIZED]: 'Finalizada'
};

function money(v) {
  return Number(v || 0).toFixed(2);
}

export default function PayrollDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const canGenerate = can('Payroll', 'generatePayroll');
  const canFinalize = can('Payroll', 'finalizePayroll');
  const canAddDetail = can('Payroll', 'addManualDetail');
  const canRemoveDetail = can('Payroll', 'removeDetail');
  const canPay = can('Payroll', 'registerPayment');
  const [data, setData] = useState(null);
  const [concepts, setConcepts] = useState([]);
  const [msg, setMsg] = useState('');
  const [manual, setManual] = useState({
    entryId: '',
    conceptId: '',
    quantity: '1',
    amount: ''
  });
  const [payForm, setPayForm] = useState({
    entryId: '',
    payment_date: todayInputDate(),
    payment_method: PAYMENT_METHOD.TRANSFER,
    notes: ''
  });

  async function load() {
    const [full, c] = await Promise.all([
      proccess('Payroll', 'getPayrollFull', [Number(id)]),
      proccess('Concept', 'listConcepts', [])
    ]);
    if (full.data) setData(full.data);
    else setMsg(full.msg || 'Error');
    if (c.data) setConcepts(c.data.filter((x) => !x.is_automatic));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function generate() {
    const r = await proccess('Payroll', 'generatePayroll', [Number(id)]);
    setMsg(r.msg);
    load();
  }

  async function finalize() {
    const r = await proccess('Payroll', 'finalizePayroll', [Number(id)]);
    setMsg(r.msg);
    load();
  }

  async function addManual(e) {
    e.preventDefault();
    const r = await proccess('Payroll', 'addManualDetail', [
      Number(manual.entryId),
      Number(manual.conceptId),
      Number(manual.quantity),
      Number(manual.amount)
    ]);
    setMsg(r.msg);
    if (!r.err) {
      setManual({ entryId: '', conceptId: '', quantity: '1', amount: '' });
      load();
    }
  }

  async function removeDetail(detailId) {
    const r = await proccess('Payroll', 'removeDetail', [detailId]);
    setMsg(r.msg);
    load();
  }

  async function registerPay(e) {
    e.preventDefault();
    const r = await proccess('Payroll', 'registerPayment', [
      Number(payForm.entryId),
      payForm.payment_date,
      payForm.payment_method,
      payForm.notes || null
    ]);
    setMsg(r.msg);
    if (!r.err) {
      setPayForm((prev) => ({ ...prev, entryId: '', notes: '' }));
      load();
    }
  }

  if (!data) {
    return (
      <div>
        <div className="page-header">
          <h2>Detalle de nómina</h2>
        </div>
        <div className="panel">{msg || 'Cargando…'}</div>
      </div>
    );
  }

  const { payroll, entries, totals } = data;
  const isDraft = payroll.status === PAYROLL_STATUS.DRAFT;
  const isFinal = payroll.status === PAYROLL_STATUS.FINALIZED;

  return (
    <div>
      <div className="page-header">
        <h2>
          Nómina #{payroll.payroll_id}{' '}
          <span className={`badge ${isDraft ? 'draft' : 'finalized'}`}>
            {statusLabel[payroll.status] || payroll.status}
          </span>
        </h2>
        <Link to="/payrolls" className="nav-link" style={{ display: 'inline-block' }}>
          ← Volver
        </Link>
      </div>

      <div className="panel">
        <p style={{ margin: '0 0 0.75rem', color: 'var(--muted)' }}>
          Período {formatDate(payroll.start_date)} → {formatDate(payroll.end_date)}
          {payroll.pay_date ? ` · Pago ${formatDate(payroll.pay_date)}` : ''}
          {payroll.notes ? ` · ${payroll.notes}` : ''}
        </p>
        <div className="stat-row">
          <div className="stat">
            <span>Ingresos</span>
            <strong>{money(totals.earnings)}</strong>
          </div>
          <div className="stat">
            <span>Deducciones</span>
            <strong>{money(totals.deductions)}</strong>
          </div>
          <div className="stat">
            <span>Neto</span>
            <strong>{money(totals.net)}</strong>
          </div>
          <div className="stat">
            <span>Empleados</span>
            <strong>{entries.length}</strong>
          </div>
        </div>
        {(canGenerate || canFinalize) && (
          <div className="actions" style={{ marginTop: '1rem' }}>
            {isDraft && (
              <>
                {canGenerate && (
                  <button type="button" onClick={generate}>
                    {entries.length ? 'Regenerar' : 'Generar'} recibos
                  </button>
                )}
                {canFinalize && (
                  <button
                    type="button"
                    onClick={finalize}
                    disabled={!entries.length}
                  >
                    Finalizar nómina
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {msg && <div className="msg">{msg}</div>}
      </div>

      {canAddDetail && isDraft && entries.length > 0 && (
        <div className="panel">
          <h3>Agregar concepto manual</h3>
          <form onSubmit={addManual} className="form-grid">
            <div className="field">
              <label>Empleado</label>
              <select
                value={manual.entryId}
                onChange={(e) => setManual((p) => ({ ...p, entryId: e.target.value }))}
                required
              >
                <option value="">Seleccionar…</option>
                {entries.map((e) => (
                  <option key={e.payroll_entry_id} value={e.payroll_entry_id}>
                    {e.first_name} {e.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Concepto</label>
              <select
                value={manual.conceptId}
                onChange={(e) => setManual((p) => ({ ...p, conceptId: e.target.value }))}
                required
              >
                <option value="">Seleccionar…</option>
                {concepts.map((c) => (
                  <option key={c.concept_id} value={c.concept_id}>
                    {c.name} ({c.effect})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Cantidad</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={manual.quantity}
                onChange={(e) => setManual((p) => ({ ...p, quantity: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label>Monto</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={manual.amount}
                onChange={(e) => setManual((p) => ({ ...p, amount: e.target.value }))}
                required
              />
            </div>
            <div className="field" style={{ alignSelf: 'end' }}>
              <button type="submit">Agregar</button>
            </div>
          </form>
        </div>
      )}

      {canPay && isFinal && (
        <div className="panel">
          <h3>Registrar pago</h3>
          <form onSubmit={registerPay} className="form-grid">
            <div className="field">
              <label>Empleado</label>
              <select
                value={payForm.entryId}
                onChange={(e) => setPayForm((p) => ({ ...p, entryId: e.target.value }))}
                required
              >
                <option value="">Seleccionar…</option>
                {entries
                  .filter((e) => !(e.payments && e.payments.length))
                  .map((e) => (
                    <option key={e.payroll_entry_id} value={e.payroll_entry_id}>
                      {e.first_name} {e.last_name} — neto {money(e.net_total)}
                    </option>
                  ))}
              </select>
            </div>
            <div className="field">
              <label>Fecha</label>
              <input
                type="date"
                value={payForm.payment_date}
                onChange={(e) => setPayForm((p) => ({ ...p, payment_date: e.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label>Método</label>
              <select
                value={payForm.payment_method}
                onChange={(e) => setPayForm((p) => ({ ...p, payment_method: e.target.value }))}
              >
                <option value={PAYMENT_METHOD.TRANSFER}>Transferencia</option>
                <option value={PAYMENT_METHOD.CASH}>Efectivo</option>
                <option value={PAYMENT_METHOD.CHECK}>Cheque</option>
              </select>
            </div>
            <div className="field">
              <label>Notas</label>
              <input
                value={payForm.notes}
                onChange={(e) => setPayForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
            <div className="field" style={{ alignSelf: 'end' }}>
              <button type="submit">Registrar pago</button>
            </div>
          </form>
        </div>
      )}

      {entries.map((entry) => (
        <div className="panel table-wrap" key={entry.payroll_entry_id}>
          <h3>
            {entry.first_name} {entry.last_name}{' '}
            <span style={{ color: 'var(--muted)', fontWeight: 400 }}>
              · Neto {money(entry.net_total)}
              {entry.payments?.length ? ' · Pagado' : ''}
            </span>
          </h3>
          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Efecto</th>
                <th>Cantidad</th>
                <th>Monto</th>
                {canRemoveDetail && isDraft && <th />}
              </tr>
            </thead>
            <tbody>
              {(entry.details || []).map((d) => (
                <tr key={d.payroll_detail_id}>
                  <td>{d.concept_name}</td>
                  <td>
                    {d.effect === CONCEPT_EFFECT.CREDIT ? 'Ingreso' : 'Deducción'}
                  </td>
                  <td>{d.quantity}</td>
                  <td>{money(d.amount)}</td>
                  {canRemoveDetail && isDraft && (
                    <td>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => removeDetail(d.payroll_detail_id)}
                      >
                        Quitar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ color: 'var(--muted)', marginTop: '0.75rem' }}>
            Ingresos {money(entry.total_earnings)} · Deducciones {money(entry.total_deductions)} ·
            Neto {money(entry.net_total)}
          </p>
        </div>
      ))}

      {!entries.length && (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--muted)' }}>
            Esta nómina aún no tiene recibos.{' '}
            {canGenerate ? 'Usa “Generar recibos”.' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
