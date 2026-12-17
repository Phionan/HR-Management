import { useEffect, useState } from 'react';
import { api } from '../api';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import ContractForm from '../components/ContractForm';
import IconButton from '../components/IconButton';
import { EditIcon, ViewIcon } from '../components/Icons';
import PageHeader from '../components/PageHeader';
import SearchBox, { matchesSearch } from '../components/SearchBox';
import { downloadContractPdf } from '../contractPdf';

export default function Contracts() {
  const [contracts, setContracts] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [mode, setMode] = useState('list'); // list | create | edit | view
  const [selected, setSelected] = useState(null);
  const [editFrom, setEditFrom] = useState('list'); // where Back returns to from the edit form
  const [toCancel, setToCancel] = useState(null); // contract waiting for confirmation
  const [cancelling, setCancelling] = useState(false);
  const [search, setSearch] = useState('');

  const visibleContracts = contracts.filter((c) =>
    matchesSearch(search, [c.staff_name, c.employee_no, c.job_title, c.contract_status])
  );

  async function loadData() {
    setLoading(true);
    try {
      const [contractRes, staffRes] = await Promise.all([api.getContracts(), api.getEmployees('Staff')]);
      setContracts(contractRes.data);
      setStaff(staffRes.data);
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function openContract(id, nextMode) {
    try {
      const res = await api.getContract(id);
      setSelected(res.data);
      setEditFrom(nextMode === 'edit' ? 'list' : 'view');
      setMode(nextMode);
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    }
  }

  function backToList() {
    setMode('list');
    setSelected(null);
    loadData();
  }

  async function handleSave(form) {
    const res = mode === 'edit' ? await api.updateContract(selected.id, form) : await api.createContract(form);
    setAlert({ type: 'success', text: res.message });

    if (mode === 'edit' && editFrom === 'view') {
      setSelected(res.data);
      setMode('view');
    } else {
      backToList();
    }
  }

  function cancelForm() {
    if (mode === 'edit' && editFrom === 'view') {
      setMode('view');
    } else {
      backToList();
    }
  }

  async function downloadPdf(contract) {
    try {
      await downloadContractPdf(contract);
    } catch (err) {
      setAlert({ type: 'error', text: `The PDF could not be created: ${err.message}` });
    }
  }

  async function cancelContract() {
    setCancelling(true);
    try {
      const res = await api.cancelContract(toCancel);
      setAlert({ type: 'success', text: 'Contract cancelled successfully' });
      if (mode === 'view') {
        setSelected(res.data);
      } else {
        loadData();
      }
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setCancelling(false);
      setToCancel(null);
    }
  }

  let content;

  if (mode === 'create' || mode === 'edit') {
    content = (
      <ContractForm
        key={selected?.id || 'new'}
        contract={mode === 'edit' ? selected : null}
        staff={staff}
        onSave={handleSave}
        onCancel={cancelForm}
      />
    );
  } else if (mode === 'view' && selected) {
    content = (
      <div className="card">
        <PageHeader title={`${selected.staff_name}: ${selected.job_title}`} onBack={backToList}>
          <button className="btn btn-light" onClick={() => downloadPdf(selected)}>Download PDF</button>
          {selected.contract_status === 'Ongoing' && (
            <button className="btn btn-danger" onClick={() => setToCancel(selected)}>Cancel Contract</button>
          )}
          <button className="btn" onClick={() => setMode('edit')}>Edit Contract</button>
        </PageHeader>
        <div className="details">
          <dl>
            <dt>Staff Member</dt><dd>{selected.staff_name} ({selected.employee_no})</dd>
            <dt>Job Title</dt><dd>{selected.job_title}</dd>
            <dt>Status</dt><dd><span className={`badge badge-${selected.contract_status.toLowerCase()}`}>{selected.contract_status}</span></dd>
            <dt>Start Date</dt><dd>{selected.start_date}</dd>
            <dt>End Date</dt><dd>{selected.end_date}</dd>
            {selected.contract_status === 'Cancelled' && (
              <>
                <dt>Cancelled On</dt>
                <dd>{selected.cancelled_on || <span className="muted">Not recorded</span>}</dd>
              </>
            )}
            <dt>Created On</dt><dd>{selected.created_at}</dd>
          </dl>
        </div>
      </div>
    );
  } else {
    content = (
      <>
      <PageHeader title="Contracts" page>
        <SearchBox value={search} onChange={setSearch} placeholder="Search staff, number, job title or status" />
        <button className="btn" onClick={() => { setSelected(null); setMode('create'); }}>
          + New Contract
        </button>
      </PageHeader>

      <div className="card">

        {loading ? (
          <p className="muted">Loading...</p>
        ) : contracts.length === 0 ? (
          <p className="muted">No contracts found.</p>
        ) : visibleContracts.length === 0 ? (
          <p className="muted">No contracts match "{search}".</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Employee No</th>
                <th>Staff Member</th>
                <th>Job Title</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleContracts.map((c) => (
                <tr key={c.id} className="clickable-row" onClick={() => openContract(c.id, 'view')}>
                  <td>{c.employee_no}</td>
                  <td>{c.staff_name}</td>
                  <td>{c.job_title}</td>
                  <td>{c.start_date}</td>
                  <td>{c.end_date}</td>
                  <td><span className={`badge badge-${c.contract_status.toLowerCase()}`}>{c.contract_status}</span></td>
                  <td className="row-actions">
                    <IconButton label="View contract" onClick={() => openContract(c.id, 'view')}>
                      <ViewIcon />
                    </IconButton>
                    <IconButton label="Edit contract" onClick={() => openContract(c.id, 'edit')}>
                      <EditIcon />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      </>
    );
  }

  return (
    <>
      <Alert alert={alert} onClose={() => setAlert(null)} />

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

      {content}
    </>
  );
}
