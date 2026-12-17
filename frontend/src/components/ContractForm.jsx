import { useState } from 'react';
import Field from './Field';
import PageHeader from './PageHeader';

// Mirrors the API: the status follows from the end date unless the contract is cancelled.
function statusFor(form) {
  if (form.cancelled) return 'Cancelled';
  if (!form.end_date) return null;
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  return form.end_date < today ? 'Expired' : 'Ongoing';
}

// Pass `contract` to edit it. Pass `fixedStaff` (an employee) to create a contract for that
// staff member without choosing one from `staff`.
export default function ContractForm({ contract, staff = [], fixedStaff, onSave, onCancel }) {
  const [form, setForm] = useState(
    contract
      ? {
          staff_id: contract.staff_id,
          job_title: contract.job_title,
          start_date: contract.start_date,
          end_date: contract.end_date,
          // Kept so that editing a cancelled contract does not reinstate it.
          // Contracts are cancelled with the Cancel Contract button, not in this form.
          cancelled: contract.contract_status === 'Cancelled',
        }
      : { staff_id: fixedStaff?.id ?? '', job_title: '', start_date: '', end_date: '', cancelled: false }
  );
  const status = statusFor(form);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});

    try {
      await onSave({ ...form, staff_id: Number(form.staff_id) });
    } catch (err) {
      setErrors(err.errors || {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <PageHeader title={contract ? 'Edit Contract' : 'New Contract'} onBack={onCancel} />

      {!fixedStaff && staff.length === 0 && (
        <p className="muted">No staff members registered yet. Register a staff member first.</p>
      )}

      <div className="grid">
        <Field label="Staff Member" error={errors.staff_id}>
          {fixedStaff ? (
            <input value={`${fixedStaff.employee_no} - ${fixedStaff.first_name} ${fixedStaff.last_name}`} disabled />
          ) : (
            <select name="staff_id" value={form.staff_id} onChange={handleChange}>
              <option value="">-- Select --</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.employee_no} - {s.first_name} {s.last_name}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field label="Job Title" error={errors.job_title}>
          <input name="job_title" value={form.job_title} onChange={handleChange} />
        </Field>

        <Field label="Start Date" error={errors.start_date}>
          <input type="date" name="start_date" value={form.start_date} onChange={handleChange} />
        </Field>

        <Field label="End Date" error={errors.end_date}>
          <input type="date" name="end_date" value={form.end_date} onChange={handleChange} />
        </Field>

        <div className="field">
          <span>Contract Status</span>
          <div className="status-value">
            {status ? (
              <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>
            ) : (
              <span className="muted">Set from the end date</span>
            )}
          </div>
        </div>
      </div>

      <div className="actions">
        <button type="button" className="btn btn-light" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn" disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
}
