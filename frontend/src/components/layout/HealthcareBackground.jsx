export function HealthcareBackground({ variant = 'app', className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none ${className}`}
      style={{
        background: variant === 'auth'
          ? 'radial-gradient(ellipse at 20% 10%, #2975ff20, transparent 60%), radial-gradient(ellipse at 90% 95%, #0dbbb51c, transparent 55%)'
          : 'linear-gradient(160deg, #2975ff09, transparent 55%)',
      }}
    />
  )
}
