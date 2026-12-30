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

/** A sheet with a real link, because a phone only opens another app from a tap. */
function sheet(title: string, link: string, copy?: string) {
  let cancel = () => {}
  const cancelled = new Promise<never>((_, reject) => { cancel = () => reject(new Error('Cancelled.')) })
  const back = document.createElement('div')
  back.setAttribute('role', 'dialog')
  back.style.cssText = 'position:fixed;inset:0;z-index:300;display:flex;align-items:flex-end;background:rgba(0,0,0,.6)'
  const box = document.createElement('div')
  box.style.cssText = 'width:100%;display:flex;flex-direction:column;gap:12px;padding:24px;border-radius:20px 20px 0 0;background:var(--surface,#fff);color:var(--ink,#14181f);text-align:center;font-size:15px'
  const heading = document.createElement('p')
  heading.textContent = title
  heading.style.fontWeight = '600'
  const open = document.createElement('a')
  open.href = link
  open.textContent = 'Open Freighter (Varial)'
  open.style.cssText = 'display:block;padding:14px;border-radius:12px;background:#7655E8;color:#fff;font-weight:600'
  box.append(heading, open)
  const button = (text: string, onClick: (b: HTMLButtonElement) => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = text
    b.style.cssText = 'padding:12px;border-radius:12px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit'
    b.onclick = () => onClick(b)
    box.append(b)
  }
  if (copy) button('Copy pairing code', (b) => void navigator.clipboard.writeText(copy).then(() => { b.textContent = 'Copied. Paste it in the wallet’s scanner.' }))
  button('Cancel', () => cancel())
  back.append(box)
  document.body.append(back)
  return { cancelled, close: () => back.remove() }
}

export async function getAddress(): Promise<{ address: string; error?: string }> {
  return { address: saved()?.address ?? '' }
}

export async function requestAccess(): Promise<{ address: string; error?: string }> {
  try {
    const wc = await client()
    const known = saved()
    if (known && wc.session.keys.includes(known.topic)) return { address: known.address }
    const { uri, approval } = await wc.connect({
      requiredNamespaces: { stellar: { chains: [CHAIN], methods: ['stellar_signXDR', 'stellar_signAuthEntry'], events: [] } },
    })
    if (!uri) throw new Error('Could not start the wallet connection.')
    const ui = sheet('Approve the connection in your wallet (set to Testnet)', `${APP}?uri=${encodeURIComponent(uri)}`, uri)
    try {
      const session = await Promise.race([approval(), ui.cancelled])
      const address = session.namespaces.stellar?.accounts[0]?.split(':')[2]
      if (!address) throw new Error('The wallet shared no Testnet account.')
      localStorage.setItem(SAVED, JSON.stringify({ topic: session.topic, address }))
      return { address }
    } finally {
      ui.close()
    }
  } catch (e) {
    return { address: '', error: e instanceof Error ? e.message : 'The wallet did not connect.' }
  }
}

async function ask<T>(method: string, params: Record<string, string>): Promise<T> {
  const wc = await client()
  const session = saved()
  if (!session || !wc.session.keys.includes(session.topic)) {
    localStorage.removeItem(SAVED)
    throw new Error('The wallet session ended. Connect your wallet again.')
  }
  const ui = sheet('Approve the request in your wallet, then come back here', APP)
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
