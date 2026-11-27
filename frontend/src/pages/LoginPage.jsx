import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FormRow from '../components/FormRow.jsx'
import { useAuth } from '../context/useAuth.js'
import { validateLogin } from '../utils/authValidation.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import loginCss from '../styles/login.css?inline'

export default function LoginPage() {
  usePageStyles(loginCss)
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loginFailed, setLoginFailed] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoginFailed(false)

    const validationErrors = validateLogin(form)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    try {
      if (await login(form.username.trim(), form.password)) {
        navigate('/')
      } else {
        setLoginFailed(true)
      }
    } catch {
      setLoginFailed(true)
    }
  }

  return (
    <>
      <section className="form-section">
        <form onSubmit={handleSubmit} noValidate className="login-form">
          {loginFailed && (
            <div>
              <p>Špatný e-mail nebo heslo!</p>
            </div>
          )}

          <FormRow
            id="username" label="E-mail:" type="text" name="username"
            value={form.username} onChange={handleChange} error={errors.username}
          />
          <FormRow
            id="password" label="Heslo:" type="password" name="password"
            value={form.password} onChange={handleChange} error={errors.password}
          />

          <button type="submit" className="login-btn">Přihlásit se</button>
        </form>
      </section>

      <div className="redirect">
        <p className="question">Ještě nemáte účet?</p>
        <Link className="link" to="/register">Registrovat</Link>
      </div>
    </>
  )
}
