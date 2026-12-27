import { useState, type FormEvent } from 'react';
import { supabase } from '../supabase';
import { Logo } from '../components/ui';

type Modo = 'entrar' | 'primeiro' | 'esqueci';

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
      } else if (modo === 'primeiro') {
        const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL } });
        if (error) throw error;
        if (!data.session) setMsg({ tipo: 'ok', txt: 'Senha criada. Confira seu e-mail e clique no link de confirmação para entrar.' });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + import.meta.env.BASE_URL });
        if (error) throw error;
        setMsg({ tipo: 'ok', txt: 'Se o e-mail estiver cadastrado, chega um link para trocar a senha.' });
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
        {modo !== 'esqueci' && (
          <label className="campo">
            <span className="campo-rot">{modo === 'primeiro' ? 'Crie sua senha' : 'Senha'}</span>
            <input type="password" required minLength={6} autoComplete={modo === 'primeiro' ? 'new-password' : 'current-password'} value={senha} onChange={(e) => setSenha(e.target.value)} />
          </label>
        )}
        {msg && <p className={msg.tipo === 'erro' ? 'msg-erro' : 'msg-ok'}>{msg.txt}</p>}
        <button className="btn btn-grande" disabled={enviando}>
          {modo === 'entrar' ? 'Entrar' : modo === 'primeiro' ? 'Criar senha' : 'Enviar link'}
        </button>
        <div className="login-links">
          {modo !== 'entrar' && <button type="button" className="link" onClick={() => setModo('entrar')}>Já tenho senha</button>}
          {modo !== 'primeiro' && <button type="button" className="link" onClick={() => setModo('primeiro')}>Primeiro acesso</button>}
          {modo !== 'esqueci' && <button type="button" className="link" onClick={() => setModo('esqueci')}>Esqueci a senha</button>}
        </div>
        <p className="login-nota">Acesso só para e-mails liberados pela Compadre.</p>
      </form>
    </div>
  );
}
