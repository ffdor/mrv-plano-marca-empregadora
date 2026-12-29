import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { DadosProvider, useDados } from './store';
import Login from './pages/Login';
import Estrategia from './pages/Estrategia';
import Inicio from './pages/Inicio';
import { Busca } from './components/Busca';
import { primeiroNome } from './plano';
import FasePage from './pages/FasePage';
import AcaoPage from './pages/AcaoPage';
import Matriz from './pages/Matriz';
import LinhaDoTempo from './pages/LinhaDoTempo';
import Priorizar from './pages/Priorizar';
import Acoes from './pages/Acoes';
import { FaseIcone, Logo } from './components/ui';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [autorizado, setAutorizado] = useState<boolean | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  const [admin, setAdmin] = useState(false);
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
    supabase.rpc('mrv_eu').then(({ data }) => {
      const eu = data as { autorizado?: boolean; nome?: string | null; admin?: boolean } | null;
      setNome(eu?.nome ?? null);
      setAdmin(Boolean(eu?.admin));
      setAutorizado(Boolean(eu?.autorizado));
    });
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
          <p>O e-mail <b>{session.user.email}</b> ainda não tem acesso a este plano. Fale com a Compadre pelo joao@compadre.cc para liberar.</p>
          <button className="btn" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </div>
    );
  }

  return (
    <DadosProvider>
      <Shell email={session.user.email ?? ''} nome={nome} admin={admin} />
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

const ICONES: Record<string, JSX.Element> = {
  inicio: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  estrategia: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  fase: <><rect x="3.5" y="4" width="17" height="16" rx="3" /><path d="M3.5 9h17M8 4v5" /></>,
  acoes: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1.2" /><circle cx="4.5" cy="12" r="1.2" /><circle cx="4.5" cy="18" r="1.2" /></>,
  usuarios: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5" /><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.4c1.6.7 2.7 2.3 3 4.6" /></>,
  tempo: <><path d="M3.5 5.5h7M7 12h10M12 18.5h8.5" strokeWidth="3" /></>,
  matriz: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M12 3.5v17M3.5 12h17" /></>,
  priorizar: <><rect x="2.5" y="7" width="19" height="10" rx="5" /><circle cx="16.5" cy="12" r="3" /></>,
};

function Icone({ nome }: { nome: keyof typeof ICONES }) {
  return <svg className="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONES[nome]}</svg>;
}

function Shell({ email, nome, admin }: { email: string; nome: string | null; admin: boolean }) {
  const { dados, erro, carregando, recarregar } = useDados();
  const loc = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);
  useEffect(() => { setMenuAberto(false); if (!loc.hash) window.scrollTo(0, 0); }, [loc.pathname, loc.hash]);
  const primeiro = primeiroNome(nome, email);

  return (
    <div className={`app ${menuAberto ? 'menu-aberto' : ''}`}>
      <aside className="lateral">
        <NavLink to="/" className="lateral-logo"><Logo /><span>Plano de marca<br />empregadora</span></NavLink>
        <nav className="lateral-nav">
          <NavLink to="/" end><Icone nome="inicio" />Início</NavLink>
          <NavLink to="/estrategia"><Icone nome="estrategia" />Estratégia</NavLink>
          <p className="lateral-sec">Fases</p>
          {dados?.fases.map((f) => (
            <NavLink key={f.id} to={`/fase/${f.id}`}><FaseIcone id={f.id} tam={20} className="nav-ico" /><span className="nav-txt">Fase {f.id.slice(1)}<small>{f.nome}</small></span></NavLink>
          ))}
          <p className="lateral-sec">Plano</p>
          <NavLink to="/acoes"><Icone nome="acoes" />Ações</NavLink>
          <NavLink to="/linha-do-tempo"><Icone nome="tempo" />Linha do tempo</NavLink>
          <NavLink to="/matriz"><Icone nome="matriz" />Matriz</NavLink>
          <NavLink to="/priorizar"><Icone nome="priorizar" />Priorizar</NavLink>
          {admin && (
            <>
              <p className="lateral-sec">Compadre</p>
              <a href="https://clientes.compadre.cc/usuarios/"><Icone nome="usuarios" />Usuários</a>
            </>
          )}
        </nav>
        <div className="lateral-user">
          <span className="avatar">{primeiro.charAt(0)}</span>
          <span className="lateral-user-txt"><b>{nome ?? primeiro}</b><small title={email}>{email}</small></span>
          <button className="link" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </aside>
      <div className="principal">
        <header className="barra-topo">
          <button className="btn-menu" aria-label="Abrir menu" onClick={() => setMenuAberto((v) => !v)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          {dados && <Busca />}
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
              <Route path="/" element={<Inicio nome={primeiro} />} />
              <Route path="/estrategia" element={<Estrategia />} />
              <Route path="/fase/:id" element={<FasePage />} />
              <Route path="/acao/:id" element={<AcaoPage />} />
              <Route path="/acoes" element={<Acoes />} />
              <Route path="/linha-do-tempo" element={<LinhaDoTempo />} />
              <Route path="/matriz" element={<Matriz />} />
              <Route path="/priorizar" element={<Priorizar />} />
              <Route path="*" element={<Inicio nome={primeiro} />} />
            </Routes>
          )}
        </main>
        <footer className="rodape">MRV&amp;CO · Plano de marca empregadora 2027 a 2029 · feito com a Compadre</footer>
      </div>
      {menuAberto && <div className="lateral-fundo" onClick={() => setMenuAberto(false)} />}
    </div>
  );
}
