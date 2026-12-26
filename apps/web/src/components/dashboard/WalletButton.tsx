import { useEffect, useState } from 'react'
import { getAddress, getNetworkDetails, isConnected, requestAccess } from '@stellar/freighter-api'
import { LogOut, Wallet } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

/** Reads the public address from Freighter. Never asks the wallet to sign. */
export default function WalletButton() {
  const navigate = useNavigate()
  const [address, setAddress] = useState('')
  const [note, setNote] = useState(() => (sessionStorage.getItem('bulwark-switched') ? 'Your wallet account changed, so the page was reloaded.' : ''))

  // The wallet sends no event, so ask which account is active every two seconds.
  useEffect(() => {
    sessionStorage.removeItem('bulwark-switched')
    if (!address) return
    let changes = 0
    const timer = setInterval(() => {
      getAddress().then((reply) => {
        if (reply.error) return
        changes = reply.address === address ? 0 : changes + 1
        if (changes !== 2) return
        clearInterval(timer)
        sessionStorage.setItem('bulwark-switched', '1')
        // A full load wipes unlocked keys and everything shown for the old account.
        window.location.assign(window.location.pathname)
      }).catch(() => {})
    }, 2000)
    return () => clearInterval(timer)
  }, [address])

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
          onClick={() => { localStorage.setItem('bulwark-signed-out', '1'); Object.keys(localStorage).filter((k) => k.startsWith('bulwark-recovery:')).forEach((k) => localStorage.removeItem(k)); window.location.assign('/dashboard') }}
          className="flex h-11 items-center gap-2 rounded-xl border border-[var(--ink-3)]/20 px-3 text-sm font-medium text-[var(--ink-2)]"
        >
          <LogOut size={18} />
          <span className="hidden md:inline">Sign out</span>
        </button>
      )}
      {note && (
        <p role="status" className="absolute right-0 top-13 z-50 w-64 rounded-xl border border-[var(--ink-3)]/20 bg-[var(--surface)] p-3 text-xs text-[var(--ink)] shadow-lg">
          {note}
        </p>
      )}
    </div>
  )
}
