import { useEffect, useState } from 'react';
import { api } from '../api';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import ContractForm from '../components/ContractForm';
import EmployeeForm from '../components/EmployeeForm';
import IconButton from '../components/IconButton';
import { EditIcon, ViewIcon } from '../components/Icons';
import PageHeader from '../components/PageHeader';
import SearchBox, { matchesSearch } from '../components/SearchBox';
import StaffContracts from '../components/StaffContracts';

// The Staff page and the Volunteers page. `type` is Staff or Volunteer.
export default function Employees({ type }) {
  const isStaff = type === 'Staff';
  const title = isStaff ? 'Staff' : 'Volunteers';

  const [employees, setEmployees] = useState([]);
  const [positions, setPositions] = useState(new Map()); // staff ID -> job title of their ongoing contract
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [mode, setMode] = useState('list'); // list | create | edit | view | contract
  const [selected, setSelected] = useState(null);
  const [editFrom, setEditFrom] = useState('list'); // where Back returns to from the edit form
  const [search, setSearch] = useState('');
  const [offerContractFor, setOfferContractFor] = useState(null); // newly registered staff member

  const visibleEmployees = employees.filter((emp) =>
    matchesSearch(search, [
      emp.first_name,
      emp.last_name,
      emp.employee_no,
      ...(isStaff ? [emp.department, positions.get(emp.id)] : [emp.campus, emp.team]),
    ])
  );

  async function loadEmployees() {
    setLoading(true);
    try {
      const [employeeRes, contractRes] = await Promise.all([
        api.getEmployees(type),
        isStaff ? api.getContracts() : Promise.resolve({ data: [] }),
      ]);
      setEmployees(employeeRes.data);
      // Contracts arrive newest first, so the first ongoing contract found is the newest.
      const ongoing = new Map();
      for (const c of contractRes.data) {
        if (c.contract_status === 'Ongoing' && !ongoing.has(c.staff_id)) {
          ongoing.set(c.staff_id, c.job_title);
        }
      }
      setPositions(ongoing);
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, [type]);

  async function openEmployee(id, nextMode) {
    try {
      const res = await api.getEmployee(id);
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
    loadEmployees();
  }

  async function handleSave(form) {
    const res = mode === 'edit' ? await api.updateEmployee(selected.id, form) : await api.createEmployee(form);
    const saved = res.data;

    // A newly registered staff member usually needs a contract next, so offer to add one.
    if (mode === 'create' && saved.employee_type === 'Staff') {
      setOfferContractFor(saved);
    }

    if (saved.employee_type !== type) {
      // The record now belongs on the other list.
      const otherList = saved.employee_type === 'Staff' ? 'Staff' : 'Volunteers';
      setAlert({ type: 'success', text: `${res.message}. ${saved.first_name} is now on the ${otherList} list.` });
      backToList();
    } else if (mode === 'edit' && editFrom === 'view') {
      setAlert({ type: 'success', text: res.message });
      setSelected(saved);
      setMode('view');
    } else {
      setAlert({ type: 'success', text: res.message });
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

  function startContract() {
    setSelected(offerContractFor);
    setOfferContractFor(null);
    setMode('contract');
  }

  async function handleContractSave(form) {
    const res = await api.createContract(form);
    setAlert({ type: 'success', text: `${res.message} for ${selected.first_name} ${selected.last_name}.` });

    // On the Staff page, show the staff member's details with their new contract.
    if (isStaff) {
      setMode('view');
      loadEmployees();
    } else {
      backToList();
    }
  }

  let content;

  if (mode === 'contract' && selected) {
    content = (
      <ContractForm fixedStaff={selected} onSave={handleContractSave} onCancel={backToList} />
    );
  } else if (mode === 'create' || mode === 'edit') {
    content = (
      <EmployeeForm
        key={selected?.id || 'new'}
        employee={mode === 'edit' ? selected : null}
        defaultType={type}
        onSave={handleSave}
        onCancel={cancelForm}
      />
    );
  } else if (mode === 'view' && selected) {
    content = (
      <>
        <div className="card">
          <PageHeader title={`${selected.first_name} ${selected.last_name}`} onBack={backToList}>
            <button className="btn" onClick={() => setMode('edit')}>Edit Details</button>
          </PageHeader>
          <div className="details">
            <div className="details-photo">
              {selected.profile_photo
                ? <img src={selected.profile_photo} alt={selected.first_name} />
                : <div className="avatar large">{selected.first_name[0]}{selected.last_name[0]}</div>}
            </div>
            <dl>
              <dt>Employee No</dt><dd>{selected.employee_no}</dd>
              <dt>Employee Type</dt><dd>{selected.employee_type}</dd>
              {isStaff && (
                <>
                  <dt>Department</dt><dd>{selected.department || <span className="muted">Not set</span>}</dd>
                </>
              )}
              {!isStaff && (
                <>
                  <dt>Campus</dt><dd>{selected.campus || <span className="muted">Not set</span>}</dd>
                  <dt>Team</dt><dd>{selected.team || <span className="muted">Not set</span>}</dd>
                </>
              )}
              <dt>Gender</dt><dd>{selected.gender}</dd>
              <dt>Date of Birth</dt><dd>{selected.date_of_birth}</dd>
              <dt>Registered On</dt><dd>{selected.created_at}</dd>
            </dl>
          </div>
        </div>

        {isStaff && <StaffContracts employee={selected} onAlert={setAlert} />}
      </>
    );
  } else {
    content = (
      <>
      <PageHeader title={title} page>
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder={isStaff ? 'Search name, number, position or department' : 'Search name, number, campus or team'}
        />
        <button className="btn" onClick={() => { setSelected(null); setMode('create'); }}>
          + Register {isStaff ? 'Staff' : 'Volunteer'}
        </button>
      </PageHeader>

      <div className="card">
        {loading ? (
          <p className="muted">Loading...</p>
        ) : employees.length === 0 ? (
          <p className="muted">No {title.toLowerCase()} registered yet.</p>
        ) : visibleEmployees.length === 0 ? (
          <p className="muted">No {title.toLowerCase()} match "{search}".</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Employee No</th>
                <th>Name</th>
                {isStaff
                  ? <><th>Position</th><th>Department</th><th>Contract</th></>
                  : <><th>Campus</th><th>Team</th></>}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleEmployees.map((emp) => (
                <tr key={emp.id} className="clickable-row" onClick={() => openEmployee(emp.id, 'view')}>
                  <td>{emp.employee_no}</td>
                  <td>
                    <div className="name-cell">
                      {emp.profile_photo
                        ? <img className="avatar small" src={emp.profile_photo} alt="" />
                        : <span className="avatar small" aria-hidden="true">{emp.first_name[0]}{emp.last_name[0]}</span>}
                      <span>{emp.first_name} {emp.last_name}</span>
                    </div>
                  </td>
                  {isStaff ? (
                    <>
                      <td>{positions.get(emp.id) || <span className="muted">—</span>}</td>
                      <td>{emp.department || <span className="muted">Not set</span>}</td>
                      <td>
                        {positions.has(emp.id)
                          ? <span className="badge badge-ongoing">Ongoing</span>
                          : <span className="muted">No ongoing contract</span>}
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{emp.campus || <span className="muted">Not set</span>}</td>
                      <td>{emp.team || <span className="muted">Not set</span>}</td>
                    </>
                  )}
                  <td className="row-actions">
                    <IconButton label="View details" onClick={() => openEmployee(emp.id, 'view')}>
                      <ViewIcon />
                    </IconButton>
                    <IconButton label="Edit details" onClick={() => openEmployee(emp.id, 'edit')}>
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

      {offerContractFor && (
        <ConfirmDialog
          title="Add a Contract?"
          message={`${offerContractFor.first_name} ${offerContractFor.last_name} was registered as ${offerContractFor.employee_no}. Would you like to add their contract now?`}
          confirmLabel="Add Contract"
          cancelLabel="Later"
          danger={false}
          onConfirm={startContract}
          onClose={() => setOfferContractFor(null)}
        />
      )}

      {content}
    </>
  );
}
