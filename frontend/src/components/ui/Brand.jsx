export default function Brand({ compact = false, pro = false, inverse = false }) {
  return (
    <span className={inverse ? 'oh-brand on-blue' : 'oh-brand'}>
      <img src="/favicon.svg" width="38" height="38" alt="" />
      {!compact && <span>One<span>Health</span></span>}
      {pro && <small>Pro</small>}
    </span>
  )
}
