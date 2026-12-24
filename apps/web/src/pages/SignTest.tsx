import { useState } from 'react'
import { requestAccess, signAuthEntry } from '@stellar/freighter-api'
import { Address, Keypair, Networks, hash, xdr } from '@stellar/stellar-sdk'
import { checkFreighterSignature } from '../lib/signCheck'

/** Temporary test page. The signed text expires at ledger 1, so the signature can never be used. */
export default function SignTest() {
  const [result, setResult] = useState('')

  async function run() {
    setResult('Waiting for Freighter…')
    try {
      const access = await requestAccess()
      if (access.error || !access.address) throw new Error('Connection not approved')
      setResult(await checkFreighterSignature({ Address, Keypair, Networks, hash, xdr }, access.address, (entry) =>
        signAuthEntry(entry, { networkPassphrase: Networks.TESTNET, address: access.address })))
    } catch (error) {
      setResult(`FAILED: ${error instanceof Error ? error.message : JSON.stringify(error)}`)
    }
  }

  return (
    <main style={{ padding: 32, fontFamily: 'system-ui' }}>
      <h1>Freighter signing test (testnet)</h1>
      <p>Approve the request in Freighter. Nothing is sent to the network.</p>
      <button type="button" onClick={() => void run()} style={{ padding: '12px 20px', margin: '16px 0' }}>Run test</button>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{result}</pre>
    </main>
  )
}
