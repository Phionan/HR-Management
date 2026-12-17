import { useEffect, useState } from 'react';
import { api } from '../api';
import ConfirmDialog from './ConfirmDialog';
import ContractForm from './ContractForm';
import IconButton from './IconButton';
import { CancelIcon, DownloadIcon, EditIcon } from './Icons';
import PageHeader from './PageHeader';
import { downloadContractPdf } from '../contractPdf';

// The contracts section of a staff member's details, where their contracts can be added,
// edited and cancelled in the same way as on the Contracts page.
export default function StaffContracts({ employee, onAlert }) {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('list'); // list | create | edit
  const [selected, setSelected] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  async function loadContracts() {
    setLoading(true);
    try {
      const res = await api.getContracts(employee.id);
      setContracts(res.data);
    } catch (err) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContracts();
  }, [employee.id]);

  function closeForm() {
    setMode('list');
    setSelected(null);
  }

  async function handleSave(form) {
    const res = mode === 'edit' ? await api.updateContract(selected.id, form) : await api.createContract(form);
    onAlert({ type: 'success', text: res.message });
    closeForm();
    loadContracts();
  }

  async function downloadPdf(contract) {
    try {
      await downloadContractPdf(contract);
    } catch (err) {
      onAlert({ type: 'error', text: `The PDF could not be created: ${err.message}` });
    }
  }

  async function cancelContract() {
    setCancelling(true);
    try {
      await api.cancelContract(toCancel);
      onAlert({ type: 'success', text: 'Contract cancelled successfully' });
      loadContracts();
    } catch (err) {
      onAlert({ type: 'error', text: err.message });
    } finally {
      setCancelling(false);
      setToCancel(null);
    }
  }

  if (mode !== 'list') {
    return (
      <ContractForm
        key={selected?.id || 'new'}
        contract={mode === 'edit' ? selected : null}
        fixedStaff={employee}
        onSave={handleSave}
        onCancel={closeForm}
      />
    );
  }

  return (
    <div className="card">
      {toCancel && (
        <ConfirmDialog
          title="Cancel Contract"
          message={`Are you sure you want to cancel this contract? ${toCancel.staff_name}'s contract as ${toCancel.job_title} will be marked as Cancelled.`}
          confirmLabel="Yes, Cancel Contract"
          busy={cancelling}
          onConfirm={cancelContract}
          onClose={() => setToCancel(null)}
        />
      )}

      <PageHeader title="Contracts">
        <button className="btn" onClick={() => setMode('create')}>+ New Contract</button>
      </PageHeader>

      {loading ? (
        <p className="muted">Loading...</p>
      ) : contracts.length === 0 ? (
        <p className="muted">{employee.first_name} has no contracts yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Job Title</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((c) => (
              <tr key={c.id}>
                <td>{c.job_title}</td>
                <td>{c.start_date}</td>
                <td>{c.end_date}</td>
                <td>
                  <span className={`badge badge-${c.contract_status.toLowerCase()}`}>{c.contract_status}</span>
                  {c.contract_status === 'Cancelled' && c.cancelled_on && (
                    <small className="muted status-date">on {c.cancelled_on}</small>
                  )}
                </td>
                <td className="row-actions">
                  <IconButton label="Download contract PDF" onClick={() => downloadPdf(c)}>
                    <DownloadIcon />
                  </IconButton>
                  <IconButton label="Edit contract" onClick={() => { setSelected(c); setMode('edit'); }}>
                    <EditIcon />
                  </IconButton>
                  {c.contract_status === 'Ongoing' && (
                    <IconButton label="Cancel contract" danger onClick={() => setToCancel(c)}>
                      <CancelIcon />
                    </IconButton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
