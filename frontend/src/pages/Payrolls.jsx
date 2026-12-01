import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { proccess } from '../api';
import { useAuth } from '../AuthContext';
import { PAYROLL_STATUS } from '../constants';

const empty = {
  start_date: '',
  end_date: '',
  pay_date: '',
  pay_frequency_id: '',
  notes: ''
};

const statusLabel = {
  [PAYROLL_STATUS.DRAFT]: 'Borrador',
  [PAYROLL_STATUS.FINALIZED]: 'Finalizada'
};

export default function Payrolls() {
  const { can } = useAuth();
  const canWrite = can('Payroll', 'insertPayroll');
  const [rows, setRows] = useState([]);
  const [freqs, setFreqs] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState('');

  async function load() {
    const [p, f] = await Promise.all([
      proccess('Payroll', 'listPayrolls', []),
      proccess('PayFrequency', 'listPayFrequencies', [])
    ]);
    if (p.data) setRows(p.data);
    else setMsg(p.msg);
    if (f.data) setFreqs(f.data);
  }

  useEffect(() => {
    load();
  }, []);

  function setField(k, v) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setMsg('');
    let r;
    if (editId) {
      r = await proccess('Payroll', 'updatePayroll', [
        editId,
        form.start_date,
        form.end_date,
        form.pay_date || null,
        PAYROLL_STATUS.DRAFT,
        Number(form.pay_frequency_id),
        form.notes
      ]);
    } else {
      r = await proccess('Payroll', 'insertPayroll', [
        form.start_date,
        form.end_date,
        form.pay_date || null,
        PAYROLL_STATUS.DRAFT,
        Number(form.pay_frequency_id),
        form.notes
      ]);
    }
    setMsg(r.msg);
    if (!r.err) {
      setForm(empty);
      setEditId(null);
      load();
    }
  }

  function startEdit(row) {
    if (row.status !== PAYROLL_STATUS.DRAFT) {
      setMsg('Solo se pueden editar nóminas en borrador');
      return;
    }
    setEditId(row.payroll_id);
    setForm({
      start_date: String(row.start_date).slice(0, 10),
      end_date: String(row.end_date).slice(0, 10),
      pay_date: row.pay_date ? String(row.pay_date).slice(0, 10) : '',
      pay_frequency_id: row.pay_frequency_id,
      notes: row.notes || ''
    });
  }

  async function remove(id) {
    const r = await proccess('Payroll', 'deletePayroll', [id]);
    setMsg(r.msg);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h2>Nóminas</h2>
      </div>
      {canWrite && (
        <div className="panel">
          <form onSubmit={onSubmit} className="form-grid">
            <div className="field">
              <label>Fecha inicio</label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setField('start_date', e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Fecha fin</label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setField('end_date', e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>Fecha de pago</label>
              <input
                type="date"
                value={form.pay_date}
                onChange={(e) => setField('pay_date', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Periodicidad</label>
              <select
                value={form.pay_frequency_id}
                onChange={(e) => setField('pay_frequency_id', e.target.value)}
                required
              >
                <option value="">Seleccionar…</option>
                {freqs.map((f) => (
                  <option key={f.pay_frequency_id} value={f.pay_frequency_id}>
                    {f.description || f.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Notas</label>
              <input value={form.notes} onChange={(e) => setField('notes', e.target.value)} />
            </div>
            <div className="field" style={{ alignSelf: 'end' }}>
              <div className="actions">
                <button type="submit">{editId ? 'Actualizar' : 'Crear borrador'}</button>
                {editId && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditId(null);
                      setForm(empty);
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </form>
          {msg && <div className="msg">{msg}</div>}
        </div>
      )}
      {!canWrite && msg && (
        <div className="panel">
          <div className="msg">{msg}</div>
        </div>
      )}
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Período</th>
              <th>Fecha de pago</th>
              <th>Periodicidad</th>
              <th>Estado</th>
              <th>Recibos</th>
              <th>Notas</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.payroll_id}>
                <td>{r.payroll_id}</td>
                <td>
                  {String(r.start_date).slice(0, 10)} → {String(r.end_date).slice(0, 10)}
                </td>
                <td>{r.pay_date ? String(r.pay_date).slice(0, 10) : '—'}</td>
                <td>{r.pay_frequency_description || r.pay_frequency_name}</td>
                <td>
                  <span
                    className={`badge ${
                      r.status === PAYROLL_STATUS.DRAFT ? 'draft' : 'finalized'
                    }`}
                  >
                    {statusLabel[r.status] || r.status}
                  </span>
                </td>
                <td>{r.entry_count ?? 0}</td>
                <td>{r.notes}</td>
                <td>
                  <div className="actions">
                    <Link to={`/payrolls/${r.payroll_id}`}>
                      <button type="button" className="secondary">
                        Abrir
                      </button>
                    </Link>
                    {canWrite && (
                      <>
                        <button type="button" className="secondary" onClick={() => startEdit(r)}>
                          Editar
                        </button>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => remove(r.payroll_id)}
                          disabled={r.status !== PAYROLL_STATUS.DRAFT}
                        >
                          Eliminar
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
