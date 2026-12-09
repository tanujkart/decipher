import { useEffect, useState } from 'react'
import PastePage from './pages/SubmitPage'
import GuidePage from './pages/ResultPage'
import ReviewPage from './pages/QueuePage'
import AuditPage from './pages/AuditPage'
import EvalPage from './pages/EvalPage'
import { parseHash } from './lib/util'
import Logo from './components/Logo'

function useRoute() {
  const [route, setRoute] = useState(parseHash())
  useEffect(() => {
    const fn = () => { setRoute(parseHash()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', fn)
    return () => window.removeEventListener('hashchange', fn)
  }, [])
  return route
}

export default function App() {
  const { parts, query } = useRoute()
  const [section, id] = parts
  const staff = ['review', 'audit', 'eval'].includes(section)

  return (
    <>
      <div className="banner" role="note">Prototype · Not for patient care</div>
      <header className="top">
        <a className="brand" href="#/new"><Logo /> <span>de<b>cipher</b></span></a>
      </header>
      <main className={staff ? 'staff' : ''}>
        {(section === 'new' || !section) && <PastePage />}
        {(section === 'guide' || section === 'plan') && <GuidePage submissionId={id} english={query.get('lang') === 'en'} alerts={(query.get('alerts') || '').split(',').filter(Boolean)} />}
        {section === 'review' && <ReviewPage selectedId={id} />}
        {section === 'audit' && <AuditPage submissionFilter={query.get('sub')} />}
        {section === 'eval' && <EvalPage />}
      </main>
    </>
  )
}
