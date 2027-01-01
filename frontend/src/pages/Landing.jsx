import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BookHeart, Box, ChevronRight,
  ClipboardList, HeartPulse, LockKeyhole,
  Menu, Play, Plus, ShieldCheck, Stethoscope, UserRound, X,
} from 'lucide-react'
import Brand from '../components/ui/Brand'
import heroImage from '../assets/anatomy.webp'
import passportArt from '../assets/tools/passport.svg'
import heartArt from '../assets/tools/heart.svg'
import medicationsArt from '../assets/tools/medications.svg'
import emergencyArt from '../assets/tools/emergency.svg'
import './landing.css'

const BodyMap = lazy(() => import('../components/symptom/BodyMap').catch(() => ({
  default: () => <p>The 3D preview is unavailable. Please refresh and try again.</p>,
})))
const demoSymptoms = ['Left knee pain', 'Right shoulder pain']
const examples = [
  { area: 'Head', sample: 'Headache' },
  { area: 'Right shoulder', sample: 'Right shoulder pain', label: 'Shoulder pain' },
  { area: 'Chest', sample: 'Cough' },
  { area: 'Back', sample: 'Back pain' },
  { area: 'Left knee', sample: 'Left knee pain', label: 'Knee pain' },
]
const navigation = [
  ['Features', '#features'], ['How it works', '#passport'], ['For doctors', '#doctors'], ['FAQ', '#faq'],
]
const features = [
  { title: 'Health passport', art: passportArt, tone: 'blue', summary: 'Keep reports and visit notes together.',
    detail: 'Keep lab reports, prescriptions and visit notes in a timeline you can bring to appointments.',
    rows: [['Lab report', 'Complete blood count'], ['Consultation', 'Annual checkup'], ['Vaccination', 'Tetanus booster']] },
  { title: 'Symptom checker', art: heartArt, tone: 'teal', summary: 'Explore symptoms on a 3D body map.',
    detail: 'Choose an example to see where symptoms may appear. Only a clinician can diagnose you.' },
  { title: 'Medications', art: medicationsArt, tone: 'purple', summary: 'Check your daily medication schedule.',
    detail: 'Review what to take and when. Check your prescription and follow your clinician’s instructions.',
    rows: [['Morning', 'Vitamin D · 8:00 am'], ['Evening', 'Iron supplement · 7:00 pm']] },
  { title: 'Emergency card', art: emergencyArt, tone: 'red', summary: 'Find allergies and emergency contacts.',
    detail: 'Sign in to open a summary of your blood group, allergies and contacts. In an emergency, call local emergency services immediately.',
    rows: [['Blood group', 'O positive'], ['Allergies', 'Penicillin'], ['Emergency contact', 'Maya · Sister']] },
]
const steps = [
  ['Create your health passport', 'Set up a patient profile with your health history, allergies and emergency contacts.'],
  ['Add records as you go', 'Upload a report or add a prescription after a visit. Check the details against the original document.'],
  ['Choose who gets access', 'Give your doctor access for a specific period. You can withdraw permission from Doctor Access.'],
]
const questions = [
  ['What is a health passport?', 'It’s a digital collection of your health history, medications, reports and visit notes. You can review it before an appointment and choose what to discuss with your doctor.'],
  ['Who can see my records?', 'You can grant a doctor access to your passport and revoke it in Doctor Access. If you use the AI symptom checker, Groq processes the symptoms you enter. Sharing your saved conditions and allergies with the checker is optional.'],
  ['Can OneHealth diagnose my symptoms?', 'No. The symptom checker offers guidance about possible next steps. The 3D map shows approximate areas associated with your entries. Talk to a qualified clinician for a diagnosis.'],
  ['How do I open my emergency card?', 'Sign in as a patient and choose Emergency. Keep your allergies and emergency contact details up to date. If someone needs urgent help, call local emergency services immediately.'],
]

function Modal({ children, onClose, wide }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    // Close while still mounted so the browser can restore keyboard focus.
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={wide ? 'oh-dialog wide' : 'oh-dialog'} aria-labelledby="dialog-title"
      onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div>
        <div className="oh-dialog-bar">
          {wide && <span className="oh-kicker">Product tour · Sample data</span>}
          <button type="button" aria-label="Close dialog" className="oh-close" onClick={onClose}><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function AccountChoice({ action }) {
  const login = action === 'login'
  return (
    <>
      <h2 id="dialog-title">{login ? 'Sign in to OneHealth' : 'Create your account'}</h2>
      <p>Choose your portal to continue.</p>
      {[[UserRound, 'Patient', 'Manage my health passport', ''], [Stethoscope, 'Doctor', 'Review shared patient records', '/doctor']]
        .map(([Icon, label, text, prefix]) => (
          <Link className="oh-role" key={label} to={prefix + '/' + action}>
            <span className="oh-icon blue"><Icon /></span>
            <span><strong>{label}</strong>{' '}<small>{text}</small></span>
            <ChevronRight size={19} />
          </Link>
        ))}
    </>
  )
}

function MapExample({ selection, onSelect }) {
  return (
    <>
      <div className="oh-examples" role="group" aria-label="Sample symptoms">
        <button type="button" aria-pressed={!selection} onClick={() => onSelect(null)}>Two areas</button>
        {examples.map(example => (
          <button key={example.area} type="button" aria-pressed={selection === example}
            onClick={() => onSelect(example)}>{example.label || example.sample}</button>
        ))}
      </div>
      <div className="oh-selection" aria-live="polite">
        <strong>Highlighted {selection ? 'area' : 'areas'}</strong>
        <span>{selection ? selection.area : 'Left knee and right shoulder'}</span>
      </div>
      <Suspense fallback={<p role="status">Loading the 3D model…</p>}>
        <BodyMap symptoms={selection ? [selection.sample] : demoSymptoms} />
      </Suspense>
    </>
  )
}

function Tour({ index, onChange }) {
  const [selection, setSelection] = useState(null)
  const { title, detail, rows, art, tone } = features[index]
  return (
    <div>
      <h2 id="dialog-title" aria-live="polite">{title}</h2>
      <p>{detail}</p>
      {rows ? (
        <div className={'oh-sample ' + tone}>
          <img src={art} alt="" width="128" height="128" />
          <dl>
            {rows.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </div>
      ) : <MapExample selection={selection} onSelect={setSelection} />}
      <div className="oh-tour-nav">
        <button type="button" disabled={!index} onClick={() => onChange(index-1)}>Previous</button>
        <div className="oh-progress" role="group" aria-label="Tour steps">
          {features.map(({ title: name }, i) => (
            <button type="button" key={name} aria-label={'Show ' + name}
              aria-current={index === i ? 'step' : undefined} onClick={() => onChange(i)} />
          ))}
        </div>
        {index < features.length-1
          ? <button type="button" className="oh-primary" onClick={() => onChange(index+1)}>Next <ArrowRight size={16} /></button>
          : <Link className="oh-primary" to="/register">Get started</Link>}
      </div>
    </div>
  )
}

function AnatomyPreview() {
  return (
    <div className="oh-anatomy" aria-hidden="true">
      <svg className="oh-orbit" viewBox="0 0 600 600" aria-hidden="true" fill="none" stroke="currentColor">
        <circle cx="300" cy="285" r="241" strokeDasharray="2 8" strokeWidth="1.5" />
        <circle cx="300" cy="285" r="218" strokeOpacity=".38" />
        <circle cx="300" cy="285" r="225" strokeDasharray="1 11.8" strokeWidth="5" />
        <path d="M59 278v14m-7-7h14M541 278v14m-7-7h14M125 112v12m-6-6h12M475 112v12m-6-6h12" strokeWidth="1.6" />
      </svg>
      <img alt="" src={heroImage} fetchPriority="high" width="1254" height="1254" />
    </div>
  )
}

function PassportExample({ step }) {
  const samples = [
    [['Blood group', 'B positive'], ['Allergies', 'Peanuts'], ['Emergency contact', 'Ravi · Brother']],
    [['Lab report', 'Lipid panel'], ['Prescription', 'Vitamin D'], ['Visit notes', 'Annual checkup']],
    [['Shared with', 'Dr. Meera Rao'], ['Access period', '24 hours'], ['Permission', 'Active']],
  ]
  return (
    <div className="oh-passport" aria-live="polite">
      <div className="oh-pass-top"><BookHeart /> Health Passport <span>Example</span></div>
      <div className="oh-pass-user"><b>AS</b><strong>Anika Shah</strong><BadgeCheck size={18} /></div>
      {samples[step].map(([label, value]) => <div className="oh-pass-line" key={label}><span>{label}</span><b>{value}</b></div>)}
    </div>
  )
}

export default function Landing() {
  const [modal, setModal] = useState(null)
  const [menu, setMenu] = useState(false)
  const [step, setStep] = useState(0)
  const menuButton = useRef(null)
  const firstMenuItem = useRef(null)
  useEffect(() => {
    if (menu) firstMenuItem.current.focus()
  }, [menu])

  function open(value) {
    if (menu) menuButton.current.focus()
    setMenu(false)
    setModal(value)
  }
  return (
    <div className="oh-home" id="home">
      <a className="oh-skip" href="#main">Skip to content</a>
      <header className="oh-header" onBlur={e => {
        if (menu && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(false)
      }} onKeyDown={e => {
        if (menu && e.key === 'Escape') { setMenu(false); menuButton.current.focus() }
      }}>
        <div className="oh-wrap">
          <Link to="/" aria-label="OneHealth home" onClick={() => { setMenu(false); window.scrollTo(0, 0) }}><Brand inverse /></Link>
          <nav aria-label="Main" id="home-navigation" data-open={menu}>
            <button ref={firstMenuItem} className="oh-map-link" onClick={() => open(1)} aria-haspopup="dialog">
              <Box size={17} /> 3D body map
            </button>
            {navigation.map(([label, url]) =>
              <a key={url} href={url} onClick={() => setMenu(false)}>{label}</a>)}
            <button className="oh-mobile-join" onClick={() => open('register')}>Get started <ArrowRight size={16} /></button>
          </nav>
          <div className="oh-actions">
            <button onClick={() => open('login')}>Sign in</button>
            <button className="oh-primary" onClick={() => open('register')}>Get started <ArrowRight size={17} /></button>
            <button className="oh-menu" ref={menuButton} aria-label={menu ? 'Close menu' : 'Open menu'}
              aria-expanded={menu} aria-controls="home-navigation" onClick={() => setMenu(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" onClick={() => setMenu(false)}>
        <section className="oh-hero">
          <div className="oh-wrap">
            <div className="oh-copy">
              <div className="oh-badge"><HeartPulse size={18} /> Digital health passport</div>
              <h1>Your health,<br /><em>in focus.</em></h1>
              <p>Map your symptoms in 3D, track medications and share records with your doctor.</p>
              <div className="oh-cta">
                <Link to="/register" className="oh-primary">Create my passport <ArrowRight size={19} /></Link>
                <button onClick={() => open(0)} className="oh-secondary"><Play size={16} fill="currentColor" /> Take a tour</button>
              </div>
              <div className="oh-note"><ShieldCheck size={18} /> You choose who can see your records.</div>
            </div>
            <AnatomyPreview />
          </div>
        </section>

        <section className="oh-wrap oh-features" id="features" aria-label="Explore features">
          {features.map(({ title, summary, art, tone }, i) =>
            <button type="button" key={title} className={tone} onClick={() => open(i)} aria-haspopup="dialog" aria-label={'Preview ' + title}>
              <img src={art} width="66" height="66" alt="" />
              <span className="oh-explore"><ArrowUpRight size={17} /></span>
              <strong>{title}</strong><small>{summary}</small>
            </button>)}
        </section>

        <section className="oh-wrap oh-steps" id="passport">
          <div>
            <span className="oh-kicker">How it works</span>
            <h2>Your records, ready for your next visit.</h2>
            {steps.map(([title, body], i) => (
              <button key={title} onClick={() => setStep(i)} aria-pressed={step === i}>
                <b>0{i+1}</b>
                <span><strong>{title}</strong>{step === i && <small>{body}</small>}</span>
                <ChevronRight size={19} />
              </button>
            ))}
          </div>
          <div className="oh-pass-bg"><PassportExample step={step} /></div>
        </section>

        <section className="oh-doctors" id="doctors">
          <div className="oh-wrap">
            <div>
              <span className="oh-kicker">OneHealth Pro · For doctors</span>
              <h2>A closer look at your patients’ history.</h2>
              <p>Find patients by ID, review the history they’ve shared and record your consultation in one workspace.</p>
              <div className="oh-cta">
                <Link className="oh-primary" to="/doctor/login">Doctor sign in <ArrowRight size={17} /></Link>
                <Link className="oh-text-link" to="/doctor/register">Register as a doctor</Link>
              </div>
            </div>
            <div className="oh-doctor-list">
              {[[LockKeyhole, 'Check consent before opening a passport'], [ClipboardList, 'Review reports and current medications'], [Stethoscope, 'Add notes and prescriptions after a visit']].map(([Icon, title]) =>
                <div key={title}><Icon size={21} /> {title}</div>)}
            </div>
          </div>
        </section>

        <section className="oh-wrap oh-faq" id="faq">
          <div><span className="oh-kicker">FAQ</span><h2>Common questions</h2></div>
          <div>
            {questions.map(([question, answer], i) =>
              <details key={question} id={[null, 'trust', null, 'emergency'][i]}>
                <summary>{question}<Plus size={20} /></summary>
                <p>{answer}</p>
                {i === 3 && <Link to="/emergency" className="oh-text-link">Open emergency card <ArrowRight size={16} /></Link>}
              </details>)}
          </div>
        </section>
      </main>

      <footer className="oh-footer">
        <div className="oh-wrap">
          <a href="#home" aria-label="Back to top"><Brand /></a>
          <div>
            <Link to="/login">Patient sign in</Link><Link to="/register">Create a passport</Link>
            <Link to="/doctor/login">Doctor sign in</Link><Link to="/doctor/register">Doctor registration</Link>
          </div>
          <p>© {new Date().getFullYear()} OneHealth</p>
          <p>For a medical emergency, call local emergency services immediately.</p>
        </div>
      </footer>
      {modal !== null && (
        <Modal wide={typeof modal === 'number'} onClose={() => setModal(null)}>
          {typeof modal === 'number' ? <Tour index={modal} onChange={setModal} /> : <AccountChoice action={modal} />}
        </Modal>
      )}
    </div>
  )
}
