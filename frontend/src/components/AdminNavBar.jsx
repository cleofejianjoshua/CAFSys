import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export const adminLinks = [
  { label: 'Dashboard', path: '/admin/dashboard' },
  { label: 'Concerns', path: '/admin/concerns' },
  { label: 'Reports', path: '/admin/reports' },
  { label: 'Submit Feedback', path: '/admin/submit-feedback' },
  { label: 'Teacher Evaluation', path: '/admin/teacher-evaluation' },
  { label: 'Notifications', path: '/admin/notifications' },
]

export const AdminNavBar = () => {
  const { user } = useAuth()

  if (String(user?.role).toLowerCase() !== 'admin') {
    return null
  }

  return (
    <header>
      <Link to="/admin/dashboard">CAFSys Admin</Link>
      <nav aria-label="Admin navigation">
        {adminLinks.map(({ label, path }) => (
          <Link key={path} to={path}>
            {label}
          </Link>
        ))}
      </nav>
    </header>
  )
}

export default AdminNavBar
