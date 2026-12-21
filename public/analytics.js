const measurementId = 'G-0LEEBNQYBF'
const consentKey = 'nexttrim-analytics'
const production = location.protocol === 'https:' && ['nexttrim.in', 'www.nexttrim.in'].includes(location.hostname)
const views = {
  home: ['/', 'Home'],
  market: ['/marketplace', 'Marketplace'],
  create: ['/quick-create', 'Quick Create'],
  edit: ['/studio', 'Studio'],
  projects: ['/projects', 'My Projects'],
  campaign: ['/campaign', 'Campaign'],
  ideas: ['/ideas', 'Idea Machine'],
}
const notice = document.querySelector('#analytics-choice')
const settings = document.querySelector('#analytics-settings')
const disableFlag = 'ga-disable-' + measurementId
let consent
try { consent = localStorage.getItem(consentKey) } catch {}
let currentView = 'home'
let lastView
let loaded = false

function send() {
  window.dataLayer.push(arguments)
}

function pageView() {
  const view = Object.hasOwn(views, currentView) ? views[currentView] : null
  if (!production || consent !== 'allow' || !view || lastView === currentView) return
  const [path, title] = view
  const fields = {
    page_location: 'https://nexttrim.in' + path,
    page_title: title + ' | NextTrim',
    page_referrer: lastView ? 'https://nexttrim.in' + views[lastView][0] : externalReferrer(),
  }
  if (!loaded) {
    loaded = true
    window.dataLayer ??= []
    send('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    })
    send('js', new Date())
    send('config', measurementId, {
      ...fields,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    })
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId
    document.head.append(script)
  }
  send('set', fields)
  send('event', 'page_view', { ...fields, send_to: measurementId })
  lastView = currentView
}

function externalReferrer() {
  try {
    const referrer = new URL(document.referrer)
    return ['http:', 'https:'].includes(referrer.protocol) ? referrer.origin : ''
  } catch { return '' }
}

export function recordAnalyticsView(view) {
  currentView = view
  pageView()
}

function setConsent(choice) {
  consent = choice
  try { localStorage.setItem(consentKey, choice) } catch {}
  window[disableFlag] = choice !== 'allow'
  notice.hidden = true
  settings.focus()
  if (choice === 'allow') {
    if (loaded) send('consent', 'update', { analytics_storage: 'granted' })
    pageView()
  } else {
    if (loaded) send('consent', 'update', { analytics_storage: 'denied' })
    lastView = undefined
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0]
      if (!/^_ga(?:_[A-Z0-9]+)?$/.test(name)) continue
      document.cookie = name + '=; Max-Age=0; Path=/; Secure'
      document.cookie = name + '=; Max-Age=0; Path=/; Domain=nexttrim.in; Secure'
    }
  }
}

if (production) {
  window[disableFlag] = consent !== 'allow'
  settings.hidden = false
  notice.hidden = consent === 'allow' || consent === 'deny'
  settings.onclick = () => {
    notice.hidden = !notice.hidden
    settings.setAttribute('aria-expanded', String(!notice.hidden))
    if (!notice.hidden) notice.querySelector('[data-analytics=deny]').focus()
  }
  notice.onclick = event => {
    const option = event.target.closest('[data-analytics]')?.dataset.analytics
    if (option === 'allow' || option === 'deny') {
      setConsent(option)
      settings.setAttribute('aria-expanded', 'false')
    }
  }
  settings.setAttribute('aria-expanded', String(!notice.hidden))
}
