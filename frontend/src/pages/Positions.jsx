import { useEffect, useState } from 'react';
import { proccess } from '../api';
import { useAuth } from '../AuthContext';

export default function Positions() {
  const { can } = useAuth();
  const canWrite = can('Position', 'insertPosition');
  const [rows, setRows] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [msg, setMsg] = useState('');
  const [editId, setEditId] = useState(null);

  async function load() {
    const r = await proccess('Position', 'listPositions', []);
    if (r.data) setRows(r.data);
    else setMsg(r.msg || 'Error');
  }

  useEffect(() => {
    load();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setMsg('');
    let r;
    if (editId) {
      r = await proccess('Position', 'updatePosition', [editId, name, description]);
    } else {
      r = await proccess('Position', 'insertPosition', [name, description]);
    }
    setMsg(r.msg);
    if (!r.err) {
      setName('');
      setDescription('');
      setEditId(null);
      load();
    }
  }

  function startEdit(row) {
    setEditId(row.position_id);
    setName(row.name);
    setDescription(row.description || '');
  }

  async function remove(id) {
    const r = await proccess('Position', 'deletePosition', [id]);
    setMsg(r.msg);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <h2>Cargos</h2>
      </div>
      {canWrite && (
        <div className="panel">
          <form onSubmit={onSubmit} className="form-grid">
            <div className="field">
              <label>Nombre</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="field">
              <label>Descripción</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="field" style={{ alignSelf: 'end' }}>
              <div className="actions">
                <button type="submit">{editId ? 'Actualizar' : 'Crear'}</button>
                {editId && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setEditId(null);
                      setName('');
                      setDescription('');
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
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Activo</th>
              {canWrite && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.position_id}>
                <td>{r.position_id}</td>
                <td>{r.name}</td>
                <td>{r.description}</td>
                <td>{r.is_active ? 'Sí' : 'No'}</td>
                {canWrite && (
                  <td>
                    <div className="actions">
                      <button type="button" className="secondary" onClick={() => startEdit(r)}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => remove(r.position_id)}
                      >
                        Desactivar
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
