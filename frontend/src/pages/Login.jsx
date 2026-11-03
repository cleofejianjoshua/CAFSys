import { Link } from 'react-router-dom'

export const Login = () => {
  return (
    <div
      className="container"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: 1,
        padding: '2rem 1.25rem',
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: '440px',
          width: '100%',
          textAlign: 'center',
        }}
      >
        <h2 style={{ marginBottom: '0.5rem', color: 'var(--primary-color)' }}>Student Sign In</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Login page placeholder for upcoming authentication tasks.
        </p>

        <div
          style={{
            padding: '1rem',
            backgroundColor: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            marginBottom: '1.5rem',
            fontSize: '0.85rem',
            color: 'var(--text-muted)',
          }}
        >
          Reference layout from user design is ready to be implemented in FE-02 / Auth task.
        </div>

        <Link to="/" className="btn btn-outline" style={{ width: '100%' }}>
          Back to Home
        </Link>
      </div>
    </div>
  )
}

export default Login

