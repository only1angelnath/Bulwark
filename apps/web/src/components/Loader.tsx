/** Same look as the loader in index.html, so one hands over to the other without a flash. */
export default function Loader({ variant = '' }: { variant?: '' | 'splash-dark' | 'splash-inline' }) {
  return (
    <div className={`splash ${variant}`} role="status" aria-label="Loading Bulwark">
      <img src="/brand/favicon.svg" alt="" />
    </div>
  )
}
