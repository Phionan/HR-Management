import { useState } from 'react';
import Field from './Field';
import PageHeader from './PageHeader';
import { CAMPUSES, DEPARTMENTS, VOLUNTEER_TEAMS } from '../options';

const emptyEmployee = {
  first_name: '',
  last_name: '',
  gender: '',
  date_of_birth: '',
  employee_type: '',
  department: '',
  campus: '',
  team: '',
  profile_photo: '',
};

// `defaultType` presets the employee type when registering, for example from the Staff list.
export default function EmployeeForm({ employee, defaultType = '', onSave, onCancel }) {
  const [form, setForm] = useState(
    employee ? { ...emptyEmployee, ...employee } : { ...emptyEmployee, employee_type: defaultType }
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handlePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrors({ ...errors, profile_photo: 'Profile photo must not be larger than 2MB' });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, profile_photo: reader.result }));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});

    try {
      await onSave(form);
    } catch (err) {
      setErrors(err.errors || {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <PageHeader
        title={employee ? `Edit ${employee.first_name} ${employee.last_name}` : `Register ${defaultType || 'Staff / Volunteer'}`}
        onBack={onCancel}
      />

      <div className="grid">
        <Field label="First Name" error={errors.first_name}>
          <input name="first_name" value={form.first_name} onChange={handleChange} />
        </Field>

        <Field label="Last Name" error={errors.last_name}>
          <input name="last_name" value={form.last_name} onChange={handleChange} />
        </Field>

        <Field label="Gender" error={errors.gender}>
          <select name="gender" value={form.gender} onChange={handleChange}>
            <option value="">-- Select --</option>
            <option>Male</option>
            <option>Female</option>
          </select>
        </Field>

        <Field label="Date of Birth" error={errors.date_of_birth}>
          <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={handleChange} />
        </Field>

        <Field label="Employee Type" error={errors.employee_type}>
          <select name="employee_type" value={form.employee_type} onChange={handleChange}>
            <option value="">-- Select --</option>
            <option>Staff</option>
            <option>Volunteer</option>
          </select>
        </Field>

        <Field label="Employee No">
          <input value={employee && form.employee_type === employee.employee_type ? employee.employee_no : 'Generated automatically'} disabled />
        </Field>

        {form.employee_type === 'Staff' && (
          <Field label="Department" error={errors.department}>
            <select name="department" value={form.department || ''} onChange={handleChange}>
              <option value="">-- Select --</option>
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
        )}

        {form.employee_type === 'Volunteer' && (
          <>
            <Field label="Campus" error={errors.campus}>
              <select name="campus" value={form.campus || ''} onChange={handleChange}>
                <option value="">-- Select --</option>
                {CAMPUSES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>

            <Field label="Team" error={errors.team}>
              <select name="team" value={form.team || ''} onChange={handleChange}>
                <option value="">-- Select --</option>
                {VOLUNTEER_TEAMS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
          </>
        )}

        <Field label="Profile Photo" error={errors.profile_photo}>
          <input type="file" accept="image/png, image/jpeg, image/gif, image/webp" onChange={handlePhoto} />
        </Field>

        {form.profile_photo && (
          <div className="photo-preview">
            <img src={form.profile_photo} alt="Preview" />
            <button type="button" className="link" onClick={() => setForm({ ...form, profile_photo: '' })}>
              Remove photo
            </button>
          </div>
        )}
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
