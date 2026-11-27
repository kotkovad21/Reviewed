import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import FormRow from '../components/FormRow.jsx'
import { useAuth } from '../context/useAuth.js'
import { validateRegister } from '../utils/authValidation.js'
import { usePageStyles } from '../hooks/usePageStyles.js'
import loginCss from '../styles/login.css?inline'

export default function RegisterPage() {
  usePageStyles(loginCss)
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', prezdivka: '', heslo: '' })
  const [errors, setErrors] = useState({})

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()

    const validationErrors = validateRegister(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    try {
      const result = await register({
        ...form, email: form.email.trim(), prezdivka: form.prezdivka.trim(),
      })
      if (!result.ok) {
        setErrors(result.errors)
        return
      }
      navigate('/login')
    } catch {
      setErrors({ email: 'Registrace se nezdařila, zkuste to prosím znovu.' })
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="login-form">
        <FormRow
          id="email" label="E-mail:" type="email" name="email" placeholder="Email"
          value={form.email} onChange={handleChange} error={errors.email}
        />
        <FormRow
          id="prezdivka" label="Uživatelské jméno:" type="text" name="prezdivka"
          placeholder="Uživatelské jméno"
          value={form.prezdivka} onChange={handleChange} error={errors.prezdivka}
        />
        <FormRow
          id="heslo" label="Heslo:" type="password" name="heslo" placeholder="Heslo"
          value={form.heslo} onChange={handleChange} error={errors.heslo}
        />

        <button type="submit" className="login-btn">Zaregistrovat se</button>
      </form>

      <div className="redirect">
        <p className="question">Už máte účet?</p>
        <Link className="link" to="/login">Přihlásit se</Link>
      </div>
    </>
  )
}
