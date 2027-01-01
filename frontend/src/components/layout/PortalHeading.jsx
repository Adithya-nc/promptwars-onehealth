export default function PortalHeading({ icon: Icon, title, description, children }) {
  return (
    <div className="portal-heading">
      <div>
        <span className="portal-symbol"><Icon size={25} aria-hidden="true" /></span>
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </div>
  )
}
