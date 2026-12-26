/* Aplicação: configura acesso e exibe dashboard, envio e catálogo do perfil ativo */
import { useState } from 'react';
import Home from './pages/Home';
import ReceiptUpload from './components/ReceiptUpload';
import ReceiptsList from './pages/ReceiptsList';
import DashboardSummary from './components/DashboardSummary';
import { keys, storage } from './services/api';
import { demo, DEMO_PROFILE } from './services/demo';

export default function App() {
  const [profileId, setProfileId] = useState(() => {
    if (demo.retomar()) return DEMO_PROFILE;
    return storage.get(keys.TOKEN_KEY) ? storage.get(keys.PROFILE_KEY) : null;
  });
  const [refresh, setRefresh] = useState(0);

  const isDemo = demo.ativa();

  /* Entra com os dados de exemplo, sem token e sem gravar nada */
  function startDemo() {
    demo.ligar();
    setProfileId(DEMO_PROFILE);
    window.scrollTo(0, 0);
  }

  if (!profileId) return <Home onLoginSuccess={(p) => setProfileId(p.id)} onDemo={startDemo} />;

  /* Sai do perfil atual mantendo o token; na demonstração, só a desliga */
  function switchProfile() {
    if (isDemo) demo.desligar();
    else storage.remove(keys.PROFILE_KEY);
    setProfileId(null);
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6 shadow-md">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">controle-financas | learnTECH</h1>
            {isDemo ? (
              <p className="text-sm text-gray-800"><strong>Demonstração</strong> com dados inventados. Nada é enviado nem gravado.</p>
            ) : (
              <p className="text-xs text-gray-700">Perfil ativo: <code>{profileId}</code></p>
            )}
          </div>
          <button type="button" onClick={switchProfile} className="rounded-lg bg-red-100 px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-200">{isDemo ? 'Sair da demonstração' : 'Trocar perfil'}</button>
        </header>
        <main className="space-y-6">
          <DashboardSummary profileId={profileId} refreshTrigger={refresh} />
          <ReceiptUpload profileId={profileId} onUploadSuccess={() => setRefresh((n) => n + 1)} />
          <ReceiptsList profileId={profileId} refreshTrigger={refresh} onChange={() => setRefresh((n) => n + 1)} />
        </main>
      </div>
    </div>
  );
}
/* Fim de App.jsx */
