import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { DadosProvider, useDados } from './store';
import Login from './pages/Login';
import Home from './pages/Home';
import FasePage from './pages/FasePage';
import AcaoPage from './pages/AcaoPage';
import Matriz from './pages/Matriz';
import Priorizar from './pages/Priorizar';
import Acoes from './pages/Acoes';
import { Logo } from './components/ui';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [autorizado, setAutorizado] = useState<boolean | null>(null);
  const [recuperando, setRecuperando] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      setSession(s);
      if (e === 'PASSWORD_RECOVERY') setRecuperando(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setAutorizado(null); return; }
    supabase.rpc('mrv_eu').then(({ data }) => setAutorizado(Boolean((data as { autorizado?: boolean } | null)?.autorizado)));
  }, [session]);

  if (session === undefined) return <div className="tela-centro">Carregando…</div>;
  if (!session) return <Login />;
  if (recuperando) return <NovaSenha onPronto={() => setRecuperando(false)} />;
  if (autorizado === null) return <div className="tela-centro">Conferindo acesso…</div>;
  if (!autorizado) {
    return (
      <div className="tela-centro">
        <div className="card" style={{ maxWidth: 460 }}>
          <Logo />
          <h2 className="h2">Acesso não liberado</h2>
          <p>O e-mail <b>{session.user.email}</b> ainda não está na lista de quem pode usar o plano. Fale com a Compadre para liberar.</p>
          <button className="btn" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </div>
    );
  }

  return (
    <DadosProvider>
      <Shell email={session.user.email ?? ''} />
    </DadosProvider>
  );
}

function NovaSenha({ onPronto }: { onPronto: () => void }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="tela-centro">
      <form className="card" style={{ maxWidth: 420, width: '100%' }} onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase.auth.updateUser({ password: senha });
        if (error) setErro(error.message); else onPronto();
      }}>
        <Logo />
        <h2 className="h2">Crie uma nova senha</h2>
        <label className="campo"><span className="campo-rot">Nova senha</span>
          <input type="password" minLength={6} required autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        {erro && <p className="msg-erro">{erro}</p>}
        <button className="btn">Salvar senha</button>
      </form>
    </div>
  );
}

function Shell({ email }: { email: string }) {
  const { dados, erro, carregando, recarregar } = useDados();
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <div className="app">
      <header className="topo">
        <div className="topo-in">
          <NavLink to="/" className="topo-logo"><Logo /><span>Plano de marca empregadora</span></NavLink>
          <nav className="menu">
            <NavLink to="/" end>Estratégia</NavLink>
            {dados?.fases.map((f) => (
              <NavLink key={f.id} to={`/fase/${f.id}`}>Fase {f.id.slice(1)}</NavLink>
            ))}
            <NavLink to="/acoes">Ações</NavLink>
            <NavLink to="/matriz">Matriz</NavLink>
            <NavLink to="/priorizar">Priorizar</NavLink>
          </nav>
          <div className="topo-user">
            <span title={email}>{email.split('@')[0]}</span>
            <button className="link" onClick={() => supabase.auth.signOut()}>Sair</button>
          </div>
        </div>
      </header>
      <main className="conteudo">
        {erro && (
          <div className="aviso">
            Não consegui carregar o plano: {erro}. <button className="link" onClick={recarregar}>Tentar de novo</button>
          </div>
        )}
        {!dados && carregando && <div className="tela-centro">Carregando o plano…</div>}
        {dados && (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/fase/:id" element={<FasePage />} />
            <Route path="/acao/:id" element={<AcaoPage />} />
            <Route path="/acoes" element={<Acoes />} />
            <Route path="/matriz" element={<Matriz />} />
            <Route path="/priorizar" element={<Priorizar />} />
            <Route path="*" element={<Home />} />
          </Routes>
        )}
      </main>
      <footer className="rodape">MRV&amp;CO · Plano de marca empregadora 2027 a 2029 · feito com a Compadre</footer>
    </div>
  );
}
