/** WalletConnect session with the Freighter (Varial) phone app, on Testnet only. */
import type SignClientType from '@walletconnect/sign-client'

// A WalletConnect project ID is public. The allowed domains are set in the Reown dashboard.
const PROJECT_ID = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID ?? 'ac0e9a20dc89307a9385dfca4bb0a4ff'
const CHAIN = 'stellar:testnet'
const APP = 'freighterwallet://wc-redirect'
const SAVED = 'bulwark-mobile-wallet'

let starting: Promise<SignClientType> | undefined
function client() {
  // Loaded only on phones, and only when the wallet is first needed.
  starting ??= import('@walletconnect/sign-client').then(({ default: SignClient }) =>
    SignClient.init({
      projectId: PROJECT_ID,
      metadata: {
        name: 'Bulwark',
        description: 'Post-quantum readiness for Stellar (testnet)',
        url: window.location.origin,
        icons: [`${window.location.origin}/brand/favicon.svg`],
      },
    }),
  )
  starting.catch(() => { starting = undefined })
  return starting
}

const saved = () => JSON.parse(localStorage.getItem(SAVED) ?? 'null') as { topic: string; address: string } | null

/**
 * A bottom sheet that is on screen from the first tap. The wallet link is added when it is ready,
 * because a phone only opens another app from a real tap.
 */
function sheet(title: string) {
  let cancel = () => {}
  const cancelled = new Promise<never>((_, reject) => { cancel = () => reject(new Error('Cancelled.')) })
  cancelled.catch(() => {})
  const back = document.createElement('div')
  back.setAttribute('role', 'dialog')
  back.setAttribute('aria-modal', 'true')
  back.style.cssText = 'position:fixed;inset:0;z-index:300;display:flex;align-items:flex-end;background:rgba(0,0,0,.6)'
  const box = document.createElement('div')
  box.style.cssText = 'width:100%;display:flex;flex-direction:column;gap:12px;padding:24px 20px calc(24px + env(safe-area-inset-bottom,0px));border-radius:24px 24px 0 0;background:var(--surface,#fff);color:var(--ink,#14181f);text-align:center;font-size:16px'
  const heading = document.createElement('p')
  heading.style.cssText = 'font-weight:700;font-size:18px'
  const detail = document.createElement('p')
  detail.setAttribute('role', 'status')
  detail.style.cssText = 'opacity:.75;font-size:14px'
  const actions = document.createElement('div')
  actions.style.cssText = 'display:flex;flex-direction:column;gap:10px'
  const close = document.createElement('button')
  close.type = 'button'
  close.textContent = 'Cancel'
  close.style.cssText = 'padding:14px;border-radius:14px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit'
  close.onclick = () => { cancel(); back.remove() }
  box.append(heading, detail, actions, close)
  back.append(box)
  document.body.append(back)
  const say = (main: string, more = '') => { heading.textContent = main; detail.textContent = more }
  say(title)
  return {
    cancelled,
    say,
    close: () => back.remove(),
    offer(link: string, copy?: string) {
      const open = document.createElement('a')
      open.href = link
      open.textContent = 'Open Freighter (Varial)'
      open.style.cssText = 'display:block;padding:16px;border-radius:14px;background:#7655E8;color:#fff;font-weight:700'
      actions.replaceChildren(open)
      if (!copy) return
      const other = document.createElement('button')
      other.type = 'button'
      other.textContent = 'App did not open? Copy the code'
      other.style.cssText = 'padding:8px;background:transparent;border:0;color:#7655E8;font-size:14px'
      other.onclick = () => void navigator.clipboard.writeText(copy).then(() => { other.textContent = 'Copied. In the app, scan or paste it under WalletConnect.' })
      actions.append(other)
    },
    /** Keeps the sheet up so the reason can be read. */
    fail(reason: string) {
      say('Could not connect', reason)
      actions.replaceChildren()
      close.textContent = 'Close'
      close.onclick = () => back.remove()
    },
  }
}

/** A request that never answers must not leave the person waiting with no explanation. */
const within = <T,>(ms: number, work: Promise<T>) =>
  Promise.race([work, new Promise<never>((_, reject) => setTimeout(() => reject(new Error(
    `No answer from the WalletConnect server. Check your connection. (Site: ${window.location.host})`,
  )), ms))])

export async function getAddress(): Promise<{ address: string; error?: string }> {
  return { address: saved()?.address ?? '' }
}

export async function requestAccess(): Promise<{ address: string; error?: string }> {
  const ui = sheet('Connecting to your wallet…')
  try {
    const wc = await Promise.race([within(20_000, client()), ui.cancelled])
    const known = saved()
    if (known && wc.session.keys.includes(known.topic)) {
      ui.close()
      return { address: known.address }
    }
    const { uri, approval } = await Promise.race([within(20_000, wc.connect({
      requiredNamespaces: { stellar: { chains: [CHAIN], methods: ['stellar_signXDR', 'stellar_signAuthEntry'], events: [] } },
    })), ui.cancelled])
    if (!uri) throw new Error('Could not start the wallet connection.')
    ui.say('Connect your wallet', 'Set the app to Testnet, approve, then come back to this page.')
    ui.offer(`${APP}?uri=${encodeURIComponent(uri)}`, uri)
    const session = await Promise.race([approval(), ui.cancelled])
    const address = session.namespaces.stellar?.accounts[0]?.split(':')[2]
    if (!address) throw new Error('The wallet shared no Testnet account.')
    localStorage.setItem(SAVED, JSON.stringify({ topic: session.topic, address }))
    ui.close()
    return { address }
  } catch (e) {
    const reason = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? 'The wallet did not connect.')
    if (reason === 'Cancelled.') ui.close()
    else ui.fail(reason)
    return { address: '', error: reason }
  }
}

async function ask<T>(method: string, params: Record<string, string>): Promise<T> {
  const wc = await client()
  const session = saved()
  if (!session || !wc.session.keys.includes(session.topic)) {
    localStorage.removeItem(SAVED)
    throw new Error('The wallet session ended. Connect your wallet again.')
  }
  const ui = sheet('Approve in your wallet')
  ui.say('Approve in your wallet', 'Then come back to this page.')
  ui.offer(APP)
  try {
    return await Promise.race([wc.request<T>({ topic: session.topic, chainId: CHAIN, request: { method, params } }), ui.cancelled])
  } finally {
    ui.close()
  }
}

export async function signTransaction(xdr: string) {
  try {
    const reply = await ask<{ signedXDR: string }>('stellar_signXDR', { xdr })
    return { signedTxXdr: reply.signedXDR, signerAddress: saved()?.address ?? '' }
  } catch (e) {
    return { signedTxXdr: '', signerAddress: '', error: { code: -1, message: e instanceof Error ? e.message : 'Not signed.' } }
  }
}

export async function signAuthEntry(preimage: string) {
  try {
    const reply = await ask<{ signedAuthEntry: string; signerAddress: string }>('stellar_signAuthEntry', { entryXdr: preimage })
    return { signedAuthEntry: reply.signedAuthEntry, signerAddress: reply.signerAddress }
  } catch (e) {
    return { signedAuthEntry: null, signerAddress: '', error: { code: -1, message: e instanceof Error ? e.message : 'Not signed.' } }
  }
}
