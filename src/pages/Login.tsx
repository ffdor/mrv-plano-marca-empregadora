import { useState, type FormEvent } from 'react';
import { supabase } from '../supabase';
import { Logo } from '../components/ui';

type Modo = 'entrar' | 'esqueci';

export default function Login() {
  const [modo, setModo] = useState<Modo>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'erro'; txt: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    setEnviando(true);
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      }
    } catch (err) {
      const t = (err as Error).message;
      setMsg({ tipo: 'erro', txt: t.includes('Invalid login') ? 'E-mail ou senha incorretos.' : t.includes('Email not confirmed') ? 'Falta confirmar o e-mail. Procure o link na sua caixa de entrada.' : t });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <div className="login-arte" aria-hidden="true">
        <svg viewBox="0 0 600 600">
          <rect x="250" y="40" width="300" height="230" rx="40" fill="#ff7c00" transform="rotate(12 400 155)" />
          <rect x="170" y="200" width="300" height="250" rx="40" fill="#016d3b" transform="rotate(-8 320 325)" />
          <rect x="90" y="300" width="240" height="200" rx="36" fill="#00d885" transform="rotate(-14 210 400)" />
          <rect x="40" y="420" width="190" height="150" rx="30" fill="#ffb400" transform="rotate(-20 135 495)" />
        </svg>
      </div>
      <form className="login-card" onSubmit={enviar}>
        <Logo />
        <p className="eyebrow">Plano de ação · 2027 a 2029</p>
        <h1 className="login-h1">Plano de <b>marca empregadora</b></h1>
        <label className="campo">
          <span className="campo-rot">E-mail</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {modo === 'entrar' && (
          <label className="campo">
            <span className="campo-rot">Senha</span>
            <input type="password" required autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </label>
        )}
        {modo === 'esqueci' && (
          <p className="msg-ok">
            O acesso é liberado pela Compadre. Fale com a gente pelo <a href="mailto:joao@compadre.cc">joao@compadre.cc</a> ou pelo WhatsApp
            de sempre, e a gente manda um link para você criar uma senha nova.
          </p>
        )}
        {msg && <p className={msg.tipo === 'erro' ? 'msg-erro' : 'msg-ok'}>{msg.txt}</p>}
        {modo === 'entrar' && <button className="btn btn-grande" disabled={enviando}>Entrar</button>}
        <div className="login-links">
          {modo === 'esqueci'
            ? <button type="button" className="link" onClick={() => setModo('entrar')}>Voltar para entrar</button>
            : <button type="button" className="link" onClick={() => setModo('esqueci')}>Esqueci a senha ou é meu primeiro acesso</button>}
        </div>
        <p className="login-nota">Acesso só para e-mails liberados pela Compadre.</p>
      </form>
    </div>
  );
}
