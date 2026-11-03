import { Link } from 'react-router-dom'

export const NotFound = () => {
  return (
    <div
      className="container"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        padding: '3rem 1.25rem',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: '4rem', color: 'var(--primary-color)', marginBottom: '0.5rem' }}>
        404
      </h1>
      <h2 style={{ marginBottom: '1rem' }}>Page Not Found</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: '400px' }}>
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Back to Home
      </Link>
    </div>
  )
}

export default NotFound

