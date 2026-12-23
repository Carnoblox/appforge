import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Cloud,
  Copy,
  FileCode2,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import AuthModal from "@/components/AuthModal";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import {
  deleteProjectFromCloud,
  listCloudProjects,
  saveProjectToCloud,
  type CloudProject,
} from "@/lib/firebaseRepository";

function Dashboard() {
  const [, navigate] = useLocation();
  const { user, loading: authLoading, logout } = useFirebaseAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [projects, setProjects] = useState<CloudProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const loadProjects = useCallback(async () => {
    if (!user) {
      setProjects([]);
      setLoading(false);
      return;
    }

    setError(null);
    setRefreshing(true);
    try {
      setProjects(await listCloudProjects());
    } catch (loadError) {
      console.error(loadError);
      setError("Não foi possível carregar seus aplicativos agora. Tente novamente em instantes.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void loadProjects();
  }, [authLoading, loadProjects]);

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    if (!term) return projects;

    return projects.filter((project) => {
      const source = project.fileName || project.config.sourceUrl || "";
      return `${project.name} ${source} ${project.config.packageName}`.toLocaleLowerCase("pt-BR").includes(term);
    });
  }, [projects, search]);

  const accountName = user?.displayName || user?.email?.split("@")[0] || "Visitante";
  const accountInitials = accountName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    await logout();
    toast.success("Você saiu da conta", { description: "Os projetos na nuvem continuam protegidos." });
  };

  const handleDuplicate = async (project: CloudProject) => {
    try {
      await saveProjectToCloud({
        name: `${project.name} (cópia)`,
        config: { ...project.config, appName: `${project.config.appName} (cópia)` },
        fileName: project.fileName,
      });
      await loadProjects();
      toast.success("Aplicativo duplicado", { description: "A cópia foi adicionada à sua conta Firebase." });
    } catch (duplicateError) {
      console.error(duplicateError);
      toast.error("Não foi possível duplicar", { description: "Verifique sua conexão e tente novamente." });
    }
  };

  const handleDelete = async (project: CloudProject) => {
    if (!project.id || !window.confirm(`Excluir “${project.name}”? Esta ação não pode ser desfeita.`)) return;

    try {
      await deleteProjectFromCloud(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      toast.success("Aplicativo excluído");
    } catch (deleteError) {
      console.error(deleteError);
      toast.error("Não foi possível excluir", { description: "Verifique sua conexão e tente novamente." });
    }
  };

  return (
    <>
      <div className="app-shell dashboard-shell">
        <aside className="app-sidebar">
          <div className="brand-lockup">
            <div className="brand-mark"><LayersMark /></div>
            <div>
              <div className="brand-name">AppForge</div>
              <div className="brand-caption">site → aplicativo</div>
            </div>
          </div>

          <div className="workspace-switcher">
            <span className="workspace-avatar">ML</span>
            <span className="workspace-copy"><small>Workspace</small><strong>Minha Loja</strong></span>
            <ChevronRight size={15} />
          </div>

          <div className="sidebar-label">Workspace</div>
          <nav className="step-nav" aria-label="Navegação do workspace">
            <button type="button" className="step-item is-active" onClick={() => navigate("/dashboard")}>
              <span className="step-icon"><LayoutDashboard size={16} /></span>
              <span className="step-copy"><strong>Meus aplicativos</strong><small>Projetos salvos</small></span>
              <ChevronRight className="step-chevron" size={15} />
            </button>
            <button type="button" className="step-item" onClick={() => navigate("/")}>
              <span className="step-icon"><Plus size={16} /></span>
              <span className="step-copy"><strong>Novo aplicativo</strong><small>Começar do zero</small></span>
            </button>
          </nav>

          <div className="sidebar-bottom">
            <div className="dashboard-sync-card">
              <Cloud size={16} />
              <span><strong>Firebase conectado</strong><small>Seus projetos ficam privados.</small></span>
            </div>
            {user ? (
              <div className="profile-row profile-authenticated" title={user.email ?? undefined}>
                {user.photoURL ? <img className="profile-avatar profile-photo" src={user.photoURL} alt="" /> : <span className="profile-avatar">{accountInitials}</span>}
                <span><strong>{accountName}</strong><small>{user.email || "Conta Firebase"}</small></span>
                <button type="button" className="profile-logout" aria-label="Sair da conta" onClick={handleLogout}><LogOut size={15} /></button>
              </div>
            ) : (
              <button type="button" className="profile-row profile-login" onClick={() => setAuthOpen(true)} disabled={authLoading}>
                <span className="profile-avatar"><LogIn size={14} /></span><span><strong>{authLoading ? "Carregando..." : "Entrar na conta"}</strong><small>Sincronize seus projetos</small></span><ChevronRight size={15} />
              </button>
            )}
          </div>
        </aside>

        <main className="main-area">
          <header className="topbar">
            <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>Meus aplicativos</strong></div>
            <div className="top-actions">
              <button type="button" className="ghost-button" onClick={() => void loadProjects()} disabled={refreshing}><RefreshCw className={refreshing ? "spin" : ""} size={15} /> Atualizar</button>
              <button type="button" className="primary-button" onClick={() => navigate("/")}><Plus size={15} /> Novo aplicativo</button>
            </div>
          </header>

          <section className="content-wrap dashboard-content">
            {authLoading ? (
              <DashboardLoading />
            ) : !user ? (
              <AuthGate onOpen={() => setAuthOpen(true)} onBack={() => navigate("/")} />
            ) : (
              <>
                <div className="dashboard-heading-row">
                  <div>
                    <div className="eyebrow"><LayoutDashboard size={14} /> PAINEL DE PROJETOS</div>
                    <h1>Seus aplicativos.<br /><span>Tudo em um só lugar.</span></h1>
                    <p className="intro-copy">Gerencie as configurações salvas na sua conta Firebase e retome qualquer projeto quando quiser.</p>
                  </div>
                  <div className="dashboard-heading-actions"><span className="cloud-status"><i /> Sincronizado com a nuvem</span><button type="button" className="primary-button" onClick={() => navigate("/")}><Plus size={15} /> Criar aplicativo</button></div>
                </div>

                <div className="dashboard-stats">
                  <StatCard label="Aplicativos salvos" value={String(projects.length)} icon={<LayoutDashboard size={17} />} />
                  <StatCard label="Armazenamento" value="Firebase" icon={<Cloud size={17} />} />
                  <StatCard label="Última atividade" value={formatRelativeDate(projects[0]?.updatedAt || projects[0]?.createdAt)} icon={<RefreshCw size={17} />} />
                </div>

                <div className="projects-toolbar">
                  <label className="project-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome, URL ou pacote" aria-label="Buscar aplicativos" /></label>
                  <span className="projects-count">{filteredProjects.length} {filteredProjects.length === 1 ? "aplicativo" : "aplicativos"}</span>
                </div>

                {error ? (
                  <div className="dashboard-message error"><span><strong>Algo não saiu como esperado.</strong>{error}</span><button type="button" className="secondary-button" onClick={() => void loadProjects()}><RefreshCw size={14} /> Tentar novamente</button></div>
                ) : loading ? (
                  <DashboardLoading compact />
                ) : filteredProjects.length === 0 ? (
                  <EmptyProjects hasSearch={Boolean(search.trim())} onClear={() => setSearch("")} onCreate={() => navigate("/" )} />
                ) : (
                  <div className="projects-grid">
                    {filteredProjects.map((project) => <ProjectCard key={project.id} project={project} onOpen={() => navigate(`/?projectId=${encodeURIComponent(project.id || "")}`)} onDuplicate={() => void handleDuplicate(project)} onDelete={() => void handleDelete(project)} />)}
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      </div>
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </>
  );
}

function ProjectCard({ project, onOpen, onDuplicate, onDelete }: { project: CloudProject; onOpen: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const color = project.config.primaryColor || "#5d5cf6";
  const source = project.fileName ? `Arquivo · ${project.fileName}` : project.config.sourceUrl || "Fonte não informada";
  const platform = project.config.platform === "both" ? "Android + iOS" : project.config.platform === "android" ? "Android" : "iOS";

  return (
    <article className="project-card">
      <div className="project-card-top"><span className="project-logo" style={{ backgroundColor: color }}>{(project.name || "A").slice(0, 1).toUpperCase()}</span><span className="project-version">v{project.config.version || "1.0.0"}</span><div className="project-card-menu"><button type="button" className="project-icon-button" aria-label={`Abrir ${project.name}`} onClick={onOpen}><ArrowUpRight size={15} /></button><button type="button" className="project-icon-button danger" aria-label={`Excluir ${project.name}`} onClick={onDelete}><Trash2 size={15} /></button></div></div>
      <button type="button" className="project-card-title" onClick={onOpen}><strong>{project.name || "Aplicativo sem nome"}</strong><ChevronRight size={16} /></button>
      <p className="project-source" title={source}>{project.fileName ? <FileCode2 size={14} /> : <GlobeIcon />}<span>{source}</span></p>
      <div className="project-card-meta"><span><PackageIcon /> {platform}</span><span><RefreshCw size={12} /> {formatDate(project.updatedAt || project.createdAt)}</span></div>
      <div className="project-card-footer"><button type="button" className="secondary-button" onClick={onOpen}>Abrir projeto <ArrowUpRight size={14} /></button><button type="button" className="project-copy-button" onClick={onDuplicate}><Copy size={14} /> Duplicar</button></div>
    </article>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return <div className="dashboard-stat"><span className="stat-icon">{icon}</span><span><small>{label}</small><strong>{value}</strong></span></div>;
}

function EmptyProjects({ hasSearch, onClear, onCreate }: { hasSearch: boolean; onClear: () => void; onCreate: () => void }) {
  if (hasSearch) return <div className="dashboard-message empty"><Search size={21} /><strong>Nenhum aplicativo encontrado</strong><span>Tente buscar por outro nome, URL ou identificador.</span><button type="button" className="secondary-button" onClick={onClear}>Limpar busca</button></div>;
  return <div className="dashboard-empty"><div className="empty-illustration"><LayoutDashboard size={27} /></div><strong>Seu primeiro aplicativo começa aqui.</strong><p>Salve uma configuração no AppForge para ela aparecer neste painel e ficar disponível em qualquer dispositivo.</p><button type="button" className="primary-button" onClick={onCreate}><Plus size={15} /> Criar primeiro aplicativo</button></div>;
}

function AuthGate({ onOpen, onBack }: { onOpen: () => void; onBack: () => void }) {
  return <div className="dashboard-auth-card"><div className="auth-gate-icon"><Cloud size={25} /></div><div><div className="eyebrow">PAINEL PRIVADO</div><h1>Entre para ver seus aplicativos.</h1><p>Seus projetos são armazenados na sua conta Firebase e só ficam visíveis para você.</p><div className="auth-gate-actions"><button type="button" className="primary-button" onClick={onOpen}><LogIn size={15} /> Entrar na conta</button><button type="button" className="secondary-button" onClick={onBack}>Voltar ao configurador</button></div></div></div>;
}

function DashboardLoading({ compact = false }: { compact?: boolean }) {
  return <div className={`dashboard-loading ${compact ? "compact" : ""}`} aria-label="Carregando aplicativos"><LoaderCircle className="spin" size={compact ? 22 : 28} /><span>{compact ? "Carregando seus aplicativos..." : "Preparando seu painel..."}</span></div>;
}

function formatDate(value: CloudProject["updatedAt"] | CloudProject["createdAt"]) {
  const date = resolveDate(value);
  if (!date) return "Data indisponível";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatRelativeDate(value: CloudProject["updatedAt"] | CloudProject["createdAt"]) {
  const date = resolveDate(value);
  if (!date) return "—";
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return "Hoje";
  if (days === 1) return "Ontem";
  if (days < 30) return `Há ${days} dias`;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(date);
}

function resolveDate(value: CloudProject["updatedAt"] | Date | null | undefined) {
  if (value instanceof Date) return value;
  if (value && typeof value === "object" && "toDate" in value) return value.toDate();
  return null;
}

function LayersMark() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>; }
function GlobeIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.2 2.4 3.3 5.4 3.3 9s-1.1 6.6-3.3 9c-2.2-2.4-3.3-5.4-3.3-9S9.8 5.4 12 3Z"/></svg>; }
function PackageIcon() { return <FileText size={12} />; }

export default Dashboard;
