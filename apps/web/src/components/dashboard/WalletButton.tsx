import { useEffect, useState } from 'react'
import { getAddress, getNetworkDetails, isConnected, requestAccess } from '../../lib/wallet'
import { LogOut, Wallet } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { lock } from '../../lib/vault'

/** Reads the public address from Freighter. Never asks the wallet to sign. */
export default function WalletButton() {
  const navigate = useNavigate()
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const { pathname } = useLocation()
  // The account now active in the wallet, when it is not the one on screen. '' means unknown to this site.
  const [other, setOther] = useState<string | null>(null)

  // The wallet sends no event, so ask which account is active every two seconds.
  useEffect(() => {
    if (!address) return
    let last: string | null = null
    const timer = setInterval(() => {
      getAddress().then((reply) => {
        if (reply.error) return
        // Ask only after two matching answers, so a brief hiccup shows nothing.
        if (reply.address === address) setOther(null)
        else if (reply.address === last) setOther(reply.address)
        last = reply.address
      }).catch(() => {})
    }, 2000)
    return () => clearInterval(timer)
  }, [address])

  async function follow() {
    const access = await requestAccess()
    if (access.error || !access.address) return setNote('Wallet connection was not approved.')
    setNote('')
    lock()
    setOther(null)
    setAddress(access.address)
    window.dispatchEvent(new CustomEvent('bulwark-wallet', { detail: access.address }))
    // Drop the old account from the URL and rebuild the page for the new one.
    navigate(pathname, { replace: true })
    window.dispatchEvent(new Event('bulwark-switch'))
  }

  useEffect(() => {
    // Empty unless this site was already allowed in Freighter.
    if (!localStorage.getItem('bulwark-signed-out')) getAddress().then((reply) => setAddress(reply.address || '')).catch(() => {})
    const connected = (event: Event) => setAddress((event as CustomEvent<string>).detail)
    window.addEventListener('bulwark-wallet', connected)
    return () => window.removeEventListener('bulwark-wallet', connected)
  }, [])

  async function onClick() {
    setNote('')
    if (address) return navigate(`/dashboard/scanner?address=${address}`)

    const installed = await isConnected()
    if (!installed.isConnected) return setNote('Freighter not found. Install it from freighter.app, then reload.')

    const access = await requestAccess()
    if (access.error || !access.address) return setNote('Wallet connection was not approved.')
    localStorage.removeItem('bulwark-signed-out')
    setAddress(access.address)
    window.dispatchEvent(new CustomEvent('bulwark-wallet', { detail: access.address }))

    const details = await getNetworkDetails()
    if (details.network !== 'TESTNET') setNote('Freighter is not on Testnet. Bulwark reads Testnet only.')
  }

  return (
    <div className="relative flex items-center gap-2">
      <button
        type="button"
        onClick={() => void onClick()}
        title={address ? 'Scan my account' : 'Connect Freighter'}
        className="flex h-11 items-center justify-center gap-2.5 rounded-xl bg-[var(--pq)] px-3.5 text-sm font-semibold text-white shadow-sm sm:px-5"
      >
        <Wallet size={18} strokeWidth={1.8} />
        {!address && <span className="sm:hidden">Connect</span>}
        <span className="hidden sm:inline">
          {address ? `Scan ${address.slice(0, 4)}…${address.slice(-4)}` : 'Connect wallet'}
        </span>
      </button>
      {address && (
        <button
          type="button"
          aria-label="Sign out"
          title="Sign out"
          // A full reload also wipes any unlocked keys from memory.
          onClick={() => { localStorage.setItem('bulwark-signed-out', '1'); localStorage.removeItem('bulwark-mobile-wallet'); Object.keys(localStorage).filter((k) => k.startsWith('bulwark-recovery:')).forEach((k) => localStorage.removeItem(k)); window.location.assign('/dashboard') }}
          className="flex h-11 items-center gap-2 rounded-xl border border-[var(--ink-3)]/20 px-3 text-sm font-medium text-[var(--ink-2)]"
        >
          <LogOut size={18} />
          <span className="hidden md:inline">Sign out</span>
        </button>
      )}
      {other !== null && createPortal(
        <div role="alertdialog" aria-modal="true" aria-labelledby="switch-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-[var(--ink-3)]/20 bg-[var(--surface)] p-6 text-sm text-[var(--ink)] shadow-xl">
            <h2 id="switch-title" className="text-lg font-semibold">You changed wallet account</h2>
            <p>This page shows {address.slice(0, 4)}…{address.slice(-4)}. Your wallet is now on {other ? `${other.slice(0, 4)}…${other.slice(-4)}` : 'another account, or is locked'}.</p>
            <button type="button" autoFocus onClick={() => void follow()} className="w-full rounded-xl bg-[var(--pq)] px-5 py-3 font-semibold text-white">{other ? `Switch to ${other.slice(0, 4)}…${other.slice(-4)}` : 'Connect this account'}</button>
            <p className="text-[var(--ink-3)]">Or switch back in your wallet and this message closes.</p>
            {note && <p role="alert" className="text-red-500">{note}</p>}
          </div>
        </div>,
        document.body,
      )}
      {note && other === null && (
        <p role="status" className="absolute right-0 top-13 z-50 w-64 rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface)] p-3 text-xs text-[var(--ink)] shadow-lg">
          {note}
        </p>
      )}
    </div>
  )
}
