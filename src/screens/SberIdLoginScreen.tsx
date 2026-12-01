import { useState } from 'react'
import { APP_NAME } from '../data/catalog'
import { Icon } from '../icons'
import { Button } from '../ui'
import './SberIdLoginScreen.css'

type SberIdLoginScreenProps = {
  onLogin: () => Promise<void>
}

export function SberIdLoginScreen({ onLogin }: SberIdLoginScreenProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onLogin()
    } catch {
      setError('Не удалось войти. Попробуйте ещё раз.')
      setBusy(false)
    }
  }

  return (
    <section className="sber-login" aria-labelledby="sber-login-title">
      <div className="sber-login__hero" aria-hidden="true">
        <span className="sber-login__mark">
          <Icon name="check" size={28} className="sber-login__mark-icon" />
        </span>
      </div>

      <div className="sber-login__copy">
        <p className="sber-login__brand">{APP_NAME}</p>
        <p className="sber-login__demo" role="note">
          Демонстрационный вход
        </p>
        <h1 id="sber-login-title" className="sber-login__title">
          Войдите через Сбер ID
        </h1>
        <p className="sber-login__lead">
          Один вход — и ваш профиль, бонусы и семья в одном месте
        </p>
      </div>

      <div className="sber-login__actions">
        <Button
          variant="primary"
          fullWidth
          className="sber-login__btn"
          onClick={() => void handleLogin()}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? 'Подключаем Сбер ID…' : 'Войти по Сбер ID'}
        </Button>
        {busy ? (
          <p className="sber-login__status" role="status">
            Подтвердите вход в безопасном окне Сбер ID
          </p>
        ) : null}
        {error ? (
          <p className="sber-login__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <p className="sber-login__note">
        В этом MVP вход имитируется: профиль подставляется без реального окна
        Сбер ID.
      </p>
    </section>
  )
}
