import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { Button } from '../components/Button'

export const Home = () => {
  const [apiStatus, setApiStatus] = useState(null)
  const [testingApi, setTestingApi] = useState(false)

  const handleTestConnection = async () => {
    setTestingApi(true)
    setApiStatus(null)
    try {
      // Pings backend health or base endpoint
      const response = await api.get('/health').catch(() => api.get('/'))
      setApiStatus({
        success: true,
        message: `Backend reachable! (Status: ${response.status})`,
      })
    } catch (err) {
      setApiStatus({
        success: false,
        message: `Configured Base URL: ${api.defaults.baseURL} (${err.message})`,
      })
    } finally {
      setTestingApi(false)
    }
  }

  return (
    <div className="container" style={{ padding: '3rem 1.25rem', flex: 1 }}>
      <div style={{ maxWidth: '720px', margin: '0 auto', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '0.75rem', color: 'var(--primary-color)' }}>
          CAFSys
        </h1>
        <p style={{ fontSize: '1.15rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
          CCS Anonymous Feedback System &mdash; Frontend Development Environment Initialized
        </p>

        <div
          className="card"
          style={{
            textAlign: 'left',
            marginBottom: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1.25rem' }}>Development Environment Status [FE-01]</h2>
          <ul
            style={{
              paddingLeft: '1.25rem',
              color: 'var(--text-main)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
            }}
          >
            <li>React 19 + Vite setup complete</li>
            <li>Folder structure configured: <code>/components</code>, <code>/pages</code>, <code>/services</code>, <code>/context</code>, <code>/hooks</code></li>
            <li>Client-side routing enabled with <code>react-router-dom</code></li>
            <li>Centralized Axios client instance configured with request &amp; response interceptors</li>
            <li>Baseline theme and CSS design tokens established</li>
          </ul>

          <div
            style={{
              marginTop: '0.75rem',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.9rem' }}>
              Backend API Base URL:
            </div>
            <code style={{ fontSize: '0.85rem', color: 'var(--primary-color)' }}>
              {api.defaults.baseURL}
            </code>
            <div style={{ marginTop: '0.75rem' }}>
              <Button
                variant="outline"
                onClick={handleTestConnection}
                loading={testingApi}
                style={{ fontSize: '0.85rem', padding: '0.4rem 0.85rem' }}
              >
                Test API Connection
              </Button>
            </div>
            {apiStatus && (
              <div
                style={{
                  marginTop: '0.75rem',
                  fontSize: '0.85rem',
                  color: apiStatus.success ? 'var(--status-success)' : 'var(--status-warning)',
                }}
              >
                {apiStatus.message}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
          <Link to="/login" className="btn btn-primary">
            Go to Login Page
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Home

