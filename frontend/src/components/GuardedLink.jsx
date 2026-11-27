import { Link } from 'react-router-dom'

export default function GuardedLink({ to, guarded = false, isAuthenticated, onRequireLogin, children }) {
  if (guarded && !isAuthenticated) {
    return <a href="#" onClick={onRequireLogin}>{children}</a>
  }
  return <Link to={to}>{children}</Link>
}