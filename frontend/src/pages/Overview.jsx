import { useEffect, useState } from 'react';
import { api } from '../api';
import Alert from '../components/Alert';
import ConfirmDialog from '../components/ConfirmDialog';
import ContractForm from '../components/ContractForm';
import EmployeeForm from '../components/EmployeeForm';

// Counts of staff, volunteers and ongoing contracts, each of which opens its page,
// and quick actions for common tasks.
export default function Overview({ onNavigate }) {
  const [counts, setCounts] = useState(null);
  const [staff, setStaff] = useState([]); // for the New Contract form
  const [alert, setAlert] = useState(null);
  const [action, setAction] = useState(null); // null | register | contract
  const [offerContractFor, setOfferContractFor] = useState(null); // newly registered staff member
  const [contractFor, setContractFor] = useState(null); // staff member the contract form is fixed to

  async function loadCounts() {
    try {
      const [employeeRes, contractRes] = await Promise.all([api.getEmployees(), api.getContracts()]);
      const employees = employeeRes.data;
      const staffMembers = employees.filter((e) => e.employee_type === 'Staff');
      setStaff(staffMembers);
      setCounts({
        staff: staffMembers.length,
        volunteers: employees.filter((e) => e.employee_type === 'Volunteer').length,
        ongoing: contractRes.data.filter((c) => c.contract_status === 'Ongoing').length,
      });
    } catch (err) {
      setAlert({ type: 'error', text: err.message });
    }
  }

  useEffect(() => {
    loadCounts();
  }, []);

  function startAction(name) {
    setAlert(null);
    setContractFor(null);
    setAction(name);
  }

  function closeForm() {
    setAction(null);
    setContractFor(null);
  }

  async function handleRegister(form) {
    const res = await api.createEmployee(form);
    const saved = res.data;
    const list = saved.employee_type === 'Staff' ? 'Staff' : 'Volunteers';
    setAlert({
      type: 'success',
      text: `${saved.first_name} ${saved.last_name} was registered as ${saved.employee_no} and is on the ${list} list.`,
    });
    setAction(null);
    loadCounts();

    // A newly registered staff member usually needs a contract next, so offer to add one.
    if (saved.employee_type === 'Staff') {
      setOfferContractFor(saved);
    }
  }

  function startContractFor(employee) {
    setOfferContractFor(null);
    setContractFor(employee);
    setAction('contract');
  }

  async function handleNewContract(form) {
    const res = await api.createContract(form);
    const saved = res.data;
    setAlert({
      type: 'success',
      text: `Contract created for ${saved.staff_name} as ${saved.job_title} (${saved.contract_status}).`,
    });
    closeForm();
    loadCounts();
  }

  if (action === 'register') {
    // No default type, so the employee type is chosen in the form.
    return <EmployeeForm onSave={handleRegister} onCancel={closeForm} />;
  }

  if (action === 'contract') {
    return (
      <ContractForm
        key={contractFor?.id || 'any'}
        staff={staff}
        fixedStaff={contractFor}
        onSave={handleNewContract}
        onCancel={closeForm}
      />
    );
  }

  const stats = [
    { label: 'Staff', value: counts?.staff, page: 'staff' },
    { label: 'Volunteers', value: counts?.volunteers, page: 'volunteers' },
    { label: 'Ongoing Contracts', value: counts?.ongoing, page: 'contracts' },
  ];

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
          onConfirm={() => startContractFor(offerContractFor)}
          onClose={() => setOfferContractFor(null)}
        />
      )}

      <h2 className="page-title">Overview</h2>

      <div className="stats">
        {stats.map((s) => (
          <button key={s.page} className="card stat" onClick={() => onNavigate(s.page)}>
            <span className="stat-value">{counts ? s.value : '–'}</span>
            <span className="stat-label">{s.label}</span>
          </button>
        ))}
      </div>

      <div className="card">
        <h2 className="card-title">Quick Actions</h2>
        <div className="quick-actions">
          <button className="quick-action" onClick={() => startAction('register')}>
            <span className="quick-action-label">Register</span>
            <span className="quick-action-hint">Add a new staff member or volunteer</span>
          </button>
          <button className="quick-action" onClick={() => startAction('contract')}>
            <span className="quick-action-label">New Contract</span>
            <span className="quick-action-hint">Create a contract for a staff member</span>
          </button>
        </div>
      </div>
    </>
  );
}
