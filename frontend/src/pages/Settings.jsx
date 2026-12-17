// A placeholder for the settings planned in the README's "Features I would add with more time".
export default function Settings() {
  const planned = [
    ['Departments', 'Add and rename the departments staff can belong to.'],
    ['Campuses', 'Add campuses as Watoto grows.'],
    ['Volunteer Teams', 'Add and rename the teams volunteers serve on.'],
    ['Users and Roles', 'Control who can manage the registry, contracts, and settings.'],
  ];

  return (
    <>
      <h2 className="page-title">Settings</h2>
      <div className="card coming-soon">
        <span className="coming-soon-badge">Coming soon</span>
        <p>
          Settings will let HR manage the lists used across the system without changing the code.
          For now, these lists are set in the code.
        </p>
        <ul className="planned-settings">
          {planned.map(([name, description]) => (
            <li key={name}>
              <strong>{name}</strong>
              <span>{description}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
