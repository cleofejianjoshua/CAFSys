import { Navigate, useLocation } from 'react-router-dom'
import AdminNavBar, { adminLinks } from '../components/AdminNavBar'
import { useAuth } from '../hooks/useAuth'

export const AdminPage = () => {
  const { isAuthenticated, loading, user } = useAuth()
  const { pathname } = useLocation()

  if (loading) {
    return <p>Loading...</p>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (String(user?.role).toLowerCase() !== 'admin') {
    return <Navigate to="/" replace />
  }

  if (pathname === '/admin' || pathname === '/admin/') {
    return <Navigate to="/admin/dashboard" replace />
  }

  const section = adminLinks.find(({ path }) => path === pathname)

  if (!section) {
    return <Navigate to="/admin/dashboard" replace />
  }

  return (
    <>
      <AdminNavBar />
      <section>
        <h1>{section.label}</h1>
      </section>
    </>
  )
}

export default AdminPage
