export const Button = ({
  children,
  type = 'button',
  variant = 'primary',
  className = '',
  disabled = false,
  loading = false,
  onClick,
  ...props
}) => {
  const variantClass = variant === 'outline' ? 'btn-outline' : 'btn-primary'

  return (
    <button
      type={type}
      className={`btn ${variantClass} ${className}`}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </button>
  )
}

export default Button

