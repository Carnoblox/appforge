import { useEffect, useMemo, useRef, useState } from "react";
import { strToU8, zipSync } from "fflate";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Chrome,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Cloud,
  CloudUpload,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileJson,
  FileText,
  Globe2,
  Github,
  Info,
  LayoutDashboard,
  Link2,
  LockKeyhole,
  LogIn,
  LogOut,
  Maximize2,
  MonitorDown,
  MoreHorizontal,
  Navigation,
  PackageCheck,
  Palette,
  PanelsTopLeft,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Save,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  SunMoon,
  Upload,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import AuthModal from "@/components/AuthModal";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";
import { getCloudProject, saveProjectToCloud, updateProjectToCloud, uploadProjectAsset, type ProjectAssets } from "@/lib/firebaseRepository";
import { defaultAppConfig, normalizeAppConfig, type AppConfig } from "@/lib/projectTypes";

type StepKey = "content" | "experience" | "navigation" | "identity" | "distribution";

const steps: Array<{ key: StepKey; label: string; description: string; icon: typeof Globe2 }> = [
  { key: "content", label: "Conteúdo", description: "Fonte e sincronização", icon: Globe2 },
  { key: "experience", label: "Experiência", description: "Tela e desempenho", icon: Smartphone },
  { key: "navigation", label: "Navegação", description: "Fluxo dentro do app", icon: Navigation },
  { key: "identity", label: "Identidade", description: "Marca e aparência", icon: Palette },
  { key: "distribution", label: "Distribuição", description: "Pacote e publicação", icon: Rocket },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
      className={`af-toggle ${checked ? "is-on" : ""}`}
    >
      <span />
    </button>
  );
}

function FieldLabel({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="field-label">
      <span>{children}</span>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

function OptionCard({
  active,
  icon,
  title,
  description,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`option-card ${active ? "is-active" : ""}`} onClick={onClick}>
      <span className="option-icon">{icon}</span>
      <span className="option-copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <span className={`radio-dot ${active ? "is-active" : ""}`}>{active && <Check size={12} strokeWidth={3} />}</span>
    </button>
  );
}

function SettingRow({
  icon,
  title,
  description,
  checked,
  onChange,
  badge,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  badge?: string;
}) {
  return (
    <div className="setting-row">
      <span className="setting-icon">{icon}</span>
      <span className="setting-copy">
        <span className="setting-title">
          {title} {badge && <em>{badge}</em>}
        </span>
        <small>{description}</small>
      </span>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

function Home() {
  const [location, navigate] = useLocation();
  const [activeStep, setActiveStep] = useState<StepKey>("content");
  const [config, setConfig] = useState<AppConfig>(defaultAppConfig);
  const [fileName, setFileName] = useState<string | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [splashFile, setSplashFile] = useState<File | null>(null);
  const [assets, setAssets] = useState<ProjectAssets>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingProject, setLoadingProject] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [brandAssetType, setBrandAssetType] = useState<"icon" | "splash">("icon");
  const [iconPreviewUrl, setIconPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const brandInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const { user, loading: authLoading, logout } = useFirebaseAuth();
  const accountName = user?.displayName || user?.email?.split("@")[0] || "Visitante";
  const accountInitials = accountName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const projectQueryId = useMemo(() => new URLSearchParams(location.split("?")[1] ?? "").get("projectId"), [location]);
  const sourceUrlStatus = useMemo(() => validateSourceUrl(config.sourceUrl), [config.sourceUrl]);

  useEffect(() => {
    if (projectQueryId) return;
    const rawDraft = localStorage.getItem("appforge-config");
    if (!rawDraft) return;

    try {
      const draft = JSON.parse(rawDraft) as { fileName?: string | null; config?: unknown };
      setConfig(normalizeAppConfig(draft.config ?? draft));
      setFileName(draft.fileName ?? null);
      setSaved(true);
      toast.info("Rascunho local restaurado", { description: "Suas últimas configurações foram recuperadas neste navegador." });
    } catch (error) {
      console.error(error);
      localStorage.removeItem("appforge-config");
    }
  }, [projectQueryId]);

  useEffect(() => {
    if (!iconFile) {
      setIconPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(iconFile);
    setIconPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [iconFile]);

  useEffect(() => {
    if (!moreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [moreOpen]);

  useEffect(() => {
    if (!projectQueryId || !user) return;

    let active = true;
    setLoadingProject(true);
    void getCloudProject(projectQueryId)
      .then((project) => {
        if (!active) return;
        if (!project) {
          toast.error("Projeto não encontrado", { description: "Ele pode ter sido removido da sua conta Firebase." });
          return;
        }
        setConfig(normalizeAppConfig(project.config));
        setFileName(project.fileName ?? null);
        setAssets(project.assets ?? {});
        setSourceFile(null);
        setIconFile(null);
        setSplashFile(null);
        setProjectId(project.id ?? projectQueryId);
        setSaved(true);
        toast.success("Projeto carregado", { description: project.name });
      })
      .catch((error) => {
        console.error(error);
        if (active) toast.error("Não foi possível abrir o projeto", { description: "Verifique sua conexão e tente novamente." });
      })
      .finally(() => {
        if (active) setLoadingProject(false);
      });

    return () => {
      active = false;
    };
  }, [projectQueryId, user]);

  const update = <K extends keyof AppConfig>(key: K, value: AppConfig[K]) => {
    setConfig((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const completion = useMemo(() => {
    let score = 0;
    if (sourceUrlStatus.valid || fileName) score += 25;
    if (config.appName) score += 25;
    if (config.packageName) score += 25;
    if (config.version) score += 25;
    return score;
  }, [config, fileName, sourceUrlStatus.valid]);

  const handleFile = (file?: File) => {
    if (!file) return;
    const allowed = ["application/zip", "text/html", "application/json", "text/javascript", "application/javascript", ""];
    if (file.size > 200 * 1024 * 1024) {
      toast.error("Arquivo muito grande", { description: "O limite para importar um projeto é de 200 MB." });
      return;
    }
    if (!allowed.includes(file.type) && !/\.(zip|html?|json|js|tsx)$/i.test(file.name)) {
      toast.error("Formato não suportado", { description: "Use ZIP, HTML, JSON, JS ou TSX." });
      return;
    }
    setSourceFile(file);
    setFileName(file.name);
    setAssets((current) => ({ ...current, source: undefined }));
    update("sourceUrl", "");
    toast.success("Arquivo do projeto selecionado", { description: `${file.name} · será incluído no próximo pacote.` });
  };

  const handleBrandFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toast.error("Imagem inválida", { description: "Use PNG, JPG ou WebP de até 5 MB." });
      return;
    }
    if (brandAssetType === "icon") setIconFile(file);
    else setSplashFile(file);
    setAssets((current) => ({ ...current, [brandAssetType]: undefined }));
    setSaved(false);
    toast.success(brandAssetType === "icon" ? "Ícone selecionado" : "Tela de abertura selecionada", { description: file.name });
  };

  const exportConfig = () => {
    const payload = { appforge: "1.0", generatedAt: new Date().toISOString(), config, fileName, assets };
    downloadBlob(JSON.stringify(payload, null, 2), `${slugify(config.appName) || "appforge"}-config.json`, "application/json");
    toast.success("Configuração exportada", { description: "O manifesto JSON foi baixado." });
  };

  const uploadPendingAssets = async (): Promise<ProjectAssets> => {
    if (!user) return assets;
    const nextAssets: ProjectAssets = {};
    if (assets.source) nextAssets.source = assets.source;
    if (assets.icon) nextAssets.icon = assets.icon;
    if (assets.splash) nextAssets.splash = assets.splash;
    if (sourceFile && nextAssets.source?.name !== sourceFile.name) nextAssets.source = await uploadProjectAsset(sourceFile);
    if (iconFile && nextAssets.icon?.name !== iconFile.name) nextAssets.icon = await uploadProjectAsset(iconFile);
    if (splashFile && nextAssets.splash?.name !== splashFile.name) nextAssets.splash = await uploadProjectAsset(splashFile);
    setAssets(nextAssets);
    return nextAssets;
  };

  const saveConfig = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const cloudAssets = await uploadPendingAssets();
      if (user) {
        const project = { name: config.appName.trim() || "Aplicativo sem nome", config, fileName, assets: cloudAssets };
        if (projectId) await updateProjectToCloud(projectId, project);
        else setProjectId(await saveProjectToCloud(project));
        setSaved(true);
        toast.success("Projeto salvo na nuvem", { description: "Suas configurações e assets estão sincronizados com o Firebase." });
      } else {
        localStorage.setItem("appforge-config", JSON.stringify({ config, fileName }));
        setSaved(true);
        toast.success("Projeto salvo neste navegador", { description: sourceFile ? "O arquivo selecionado ficará disponível nesta sessão." : "Entre na sua conta para sincronizar com o Firebase." });
      }
    } catch (error) {
      console.error(error);
      localStorage.setItem("appforge-config", JSON.stringify({ config, fileName }));
      setSaved(true);
      toast.error("Não foi possível salvar na nuvem", { description: "Um rascunho local foi mantido neste navegador." });
    } finally {
      setSaving(false);
    }
  };

  const generateApp = async () => {
    if (!fileName && !sourceUrlStatus.valid) {
      setActiveStep("content");
      toast.error("Adicione uma fonte válida", { description: "Informe uma URL http(s) válida ou selecione um arquivo de projeto." });
      return;
    }

    const generatedAt = new Date().toISOString();
    const safeName = slugify(config.appName) || "appforge-app";
    const sourcePath = sourceFile ? `source/${safeFileName(sourceFile.name)}` : null;
    const manifest = { appforge: "1.0", generatedAt, name: config.appName, source: fileName ? { type: "file", name: fileName, path: sourcePath } : { type: "url", url: config.sourceUrl }, config, assets, notes: "Pacote gerado localmente pelo AppForge para hospedagem estática." };
    const files: Record<string, Uint8Array> = {
      "appforge-manifest.json": strToU8(JSON.stringify(manifest, null, 2)),
      "index.html": strToU8(createRuntimeHtml(config, fileName, sourcePath)),
      "README.md": strToU8(createPackageReadme(config, fileName)),
    };
    if (sourceFile) files[sourcePath || `source/${safeFileName(sourceFile.name)}`] = new Uint8Array(await sourceFile.arrayBuffer());
    if (iconFile) files[`assets/${safeFileName(iconFile.name)}`] = new Uint8Array(await iconFile.arrayBuffer());
    if (splashFile) files[`assets/${safeFileName(splashFile.name)}`] = new Uint8Array(await splashFile.arrayBuffer());
    if (config.cache || config.offlinePage) {
      files["service-worker.js"] = strToU8(createServiceWorker(config.offlinePage));
      files["offline.html"] = strToU8(createOfflinePage(config.appName));
    }
    downloadBlob(zipSync(files, { level: 6 }), `${safeName}-appforge.zip`, "application/zip");
    setSaved(true);
    toast.success("Aplicativo gerado", { description: "O pacote ZIP foi baixado e está pronto para abrir ou distribuir." });
  };

  const openAndroidBuild = async () => {
    if (fileName) {
      setActiveStep("content");
      toast.info("Build Android por URL", { description: "A geração pelo workflow usa uma URL http(s) nesta etapa. O suporte a arquivos importados será conectado em seguida." });
      return;
    }
    if (!fileName && !sourceUrlStatus.valid) {
      setActiveStep("content");
      toast.error("Adicione uma fonte válida", { description: "Informe uma URL http(s) válida ou selecione um arquivo de projeto." });
      return;
    }

    const buildInput = {
      version_name: config.version || "1.0.0",
      app_name: config.appName.trim() || "Meu aplicativo",
      package_name: config.packageName,
      source_url: config.sourceUrl,
      orientation: config.orientation,
      fullscreen: config.fullscreen,
      cache: config.cache,
      offline_page: config.offlinePage,
      primary_color: config.primaryColor,
    };
    const workflowUrl = "https://github.com/Carnoblox/appforge/actions/workflows/build-apk.yml";
    const configJson = JSON.stringify(buildInput, null, 2);
    const configFileName = `${slugify(config.appName) || "appforge"}-apk-config.json`;
    const openManualWorkflow = () => {
      window.open(workflowUrl, "_blank", "noopener,noreferrer");
      downloadBlob(configJson, configFileName, "application/json");
      toast.info("Fluxo manual aberto", { description: "Use os valores do arquivo baixado no botão Run workflow do GitHub Actions." });
    };
    const buildApiUrl = (import.meta.env.VITE_ANDROID_BUILD_API_URL?.trim() || "https://appforge.samueldejesussouza524.workers.dev").replace(/\/$/, "");
    try {
      const response = await fetch(buildApiUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: configJson,
      });
      const result = await response.json().catch(() => ({})) as { error?: string; status?: number };
      if (!response.ok) {
        const status = result.status ? ` (HTTP ${result.status})` : ` (HTTP ${response.status})`;
        throw new Error(`${result.error || "O Worker recusou a solicitação."}${status}`);
      }
      downloadBlob(configJson, configFileName, "application/json");
      toast.success("Compilação iniciada", { description: "O GitHub Actions aceitou o pedido para gerar seu APK assinado." });
    } catch (error) {
      console.error(error);
      const detail = error instanceof Error ? error.message : "Erro de rede inesperado.";
      toast.error("Não foi possível iniciar o build automático", {
        description: `${detail} Você pode usar o fluxo manual do GitHub.`,
        action: { label: "Abrir fluxo manual", onClick: openManualWorkflow },
      });
    }
  };

  const resetConfiguration = () => {
    if (!window.confirm("Restaurar a configuração padrão? O rascunho atual será substituído.")) return;
    setConfig(defaultAppConfig);
    setFileName(null);
    setSourceFile(null);
    setIconFile(null);
    setSplashFile(null);
    setAssets({});
    setProjectId(null);
    setSaved(false);
    localStorage.removeItem("appforge-config");
    setMoreOpen(false);
    navigate("/");
    toast.success("Configuração restaurada");
  };

  const clearLocalDraft = () => {
    localStorage.removeItem("appforge-config");
    setMoreOpen(false);
    toast.success("Rascunho local removido");
  };

  const goNext = () => {
    const index = steps.findIndex((step) => step.key === activeStep);
    setActiveStep(steps[Math.min(index + 1, steps.length - 1)].key);
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Você saiu da conta", { description: "Seus dados locais continuam disponíveis neste navegador." });
  };

  return (
    <>
    <div className="app-shell">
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
          <ChevronDown size={15} />
        </div>

        <div className="sidebar-label">Configuração</div>
        <nav className="step-nav" aria-label="Etapas de configuração">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const active = activeStep === step.key;
            return (
              <button key={step.key} type="button" className={`step-item ${active ? "is-active" : ""}`} onClick={() => setActiveStep(step.key)}>
                <span className="step-number">{index + 1}</span>
                <span className="step-icon"><Icon size={16} /></span>
                <span className="step-copy"><strong>{step.label}</strong><small>{step.description}</small></span>
                {active && <ChevronRight className="step-chevron" size={15} />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="health-card">
            <div className="health-top"><span className="status-pulse" /> <span>Projeto pronto para gerar</span><CircleHelp size={14} /></div>
            <div className="health-progress"><span style={{ width: `${completion}%` }} /></div>
            <div className="health-meta"><span>{completion}% completo</span><span>v{config.version}</span></div>
          </div>
          <button type="button" className="sidebar-link" onClick={() => navigate("/dashboard")}><LayoutDashboard size={16} /> Meus aplicativos</button>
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
          <div className="breadcrumbs"><span>Projetos</span><ChevronRight size={14} /><strong>Minha Loja</strong><span className="live-pill"><i /> Ao vivo</span></div>
          <div className="top-actions">
            {!user && <button type="button" className="ghost-button account-top-button" onClick={() => setAuthOpen(true)}><Chrome size={15} /> Entrar</button>}
            <button type="button" className="ghost-button" onClick={() => navigate("/dashboard")}><LayoutDashboard size={15} /> Meus apps</button>
            <button type="button" className="ghost-button" onClick={() => { setPreviewExpanded(true); previewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }}><Play size={15} /> Testar prévia</button>
            <button type="button" className="ghost-button" onClick={exportConfig}><ArrowDownToLine size={15} /> Exportar</button>
            <button type="button" className="ghost-button" onClick={() => void openAndroidBuild()}><Github size={15} /> Gerar APK</button>
            <button type="button" className="primary-button" onClick={() => void generateApp()}><Rocket size={15} /> Gerar ZIP</button>
          </div>
        </header>

        <section className="content-wrap">
          <div className="intro-row">
            <div>
              <div className="eyebrow"><Sparkles size={14} /> CONFIGURADOR DE APLICATIVO</div>
              <h1>Configure uma vez.<br /><span>Publique em qualquer lugar.</span></h1>
              <p className="intro-copy">Transforme seu site em uma experiência de aplicativo rápida, nativa e pronta para distribuição.</p>
            </div>
            <div className="intro-actions">
              <div className="last-saved"><span className="saved-dot" /> {loadingProject ? "Carregando projeto..." : saved ? "Salvo agora" : "Rascunho não salvo"}</div>
              <div className="more-menu-wrap"><button type="button" className="icon-button" aria-label="Mais opções" aria-expanded={moreOpen} onClick={() => setMoreOpen((current) => !current)}><MoreHorizontal size={19} /></button>{moreOpen && <div className="more-menu"><button type="button" onClick={exportConfig}><FileJson size={14} /> Exportar manifesto</button><button type="button" onClick={clearLocalDraft}><Download size={14} /> Limpar rascunho local</button><button type="button" onClick={resetConfiguration}><RefreshCw size={14} /> Restaurar padrão</button></div>}</div>
            </div>
          </div>

          <div className="workspace-grid">
            <section className="config-column">
              {activeStep === "content" && (
                <>
                  <SectionHeading eyebrow="01 · FONTE DO APP" title="De onde vem seu aplicativo?" description="Escolha uma URL ou envie os arquivos do projeto. Você poderá trocar a fonte depois." />
                  <div className="source-card card-surface">
                    <div className="source-tabs"><button type="button" className={!fileName ? "is-active" : ""} onClick={() => { setFileName(null); setSourceFile(null); setAssets((current) => ({ ...current, source: undefined })); }}><Link2 size={15} /> URL do site</button><button type="button" className={fileName ? "is-active" : ""} onClick={() => fileInputRef.current?.click()}><FileCode2 size={15} /> Arquivos do projeto</button></div>
                    {!fileName ? (
                      <div className="url-field-wrap"><Globe2 size={17} /><input aria-label="URL do site" value={config.sourceUrl} onChange={(event) => update("sourceUrl", event.target.value)} placeholder="https://seusite.com.br" /><span className={`url-check ${sourceUrlStatus.valid ? "is-valid" : "is-invalid"}`}>{sourceUrlStatus.valid ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />} {sourceUrlStatus.label}</span></div>
                    ) : (
                      <div className="file-selected"><span className="file-icon"><FileCode2 size={19} /></span><span><strong>{fileName}</strong><small>{sourceFile ? "Arquivo selecionado para gerar" : assets.source ? "Arquivo salvo no Firebase" : "Arquivo importado anteriormente"}</small></span><button type="button" onClick={() => { setFileName(null); setSourceFile(null); setAssets((current) => ({ ...current, source: undefined })); }} aria-label="Remover arquivo"><X size={16} /></button></div>
                    )}
                    <input ref={fileInputRef} type="file" hidden accept=".zip,.html,.json,.js,.tsx" onChange={(event) => { handleFile(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                    {!fileName && <button type="button" className="dropzone" onClick={() => fileInputRef.current?.click()}><CloudUpload size={20} /><span><strong>Arraste um .zip ou clique para enviar</strong><small>HTML, React, Vue ou projeto exportado · até 200 MB</small></span><Upload size={16} /></button>}
                  </div>

                  <div className="section-divider" />
                  <SectionHeading eyebrow="02 · ATUALIZAÇÕES" title="Como o conteúdo deve se comportar?" description="Defina se as mudanças do site chegam automaticamente ao aplicativo publicado." />
                  <div className="choice-grid two-cols">
                    <OptionCard active={config.updateMode === "live"} icon={<RefreshCw size={19} />} title="Sempre atualizado" description="Alterações no site refletem no app automaticamente." onClick={() => update("updateMode", "live")} />
                    <OptionCard active={config.updateMode === "frozen"} icon={<LockKeyhole size={19} />} title="Versão congelada" description="O app mantém esta versão até você publicar outra." onClick={() => update("updateMode", "frozen")} />
                  </div>
                  <div className={`callout ${config.updateMode === "live" ? "callout-blue" : "callout-amber"}`}><Info size={17} /><span>{config.updateMode === "live" ? <><strong>Modo sincronizado.</strong> Ideal para lojas, portais e conteúdos que mudam com frequência.</> : <><strong>Modo controlado.</strong> Ideal para lançamentos que precisam de aprovação antes de atualizar.</>}</span></div>
                </>
              )}

              {activeStep === "experience" && (
                <>
                  <SectionHeading eyebrow="01 · TELA E DISPOSITIVO" title="A experiência do app é sua." description="Ajuste como o aplicativo ocupa a tela e como ele responde a cada dispositivo." />
                  <div className="field-group"><FieldLabel hint="O usuário pode alterar depois">Orientação do dispositivo</FieldLabel><div className="choice-grid three-cols"><OptionCard active={config.orientation === "user"} icon={<Smartphone size={18} />} title="Automática" description="Escolha do usuário" onClick={() => update("orientation", "user")} /><OptionCard active={config.orientation === "portrait"} icon={<MonitorDown size={18} />} title="Retrato" description="Somente em pé" onClick={() => update("orientation", "portrait")} /><OptionCard active={config.orientation === "landscape"} icon={<MonitorDown className="landscape-icon" size={18} />} title="Paisagem" description="Somente deitado" onClick={() => update("orientation", "landscape")} /></div></div>
                  <div className="section-divider" />
                  <SectionHeading eyebrow="02 · IMERSÃO" title="Quanto do sistema aparece?" description="Escolha entre uma experiência imersiva ou com as barras do celular visíveis." />
                  <div className="settings-card card-surface"><SettingRow icon={<Maximize2 size={17} />} title="Tela cheia" description="Oculta a barra de status e navegação do sistema." checked={config.fullscreen} onChange={(value) => update("fullscreen", value)} badge="Recomendado" /><SettingRow icon={<Sparkles size={17} />} title="Modo imersivo" description="Mantém o conteúdo em tela cheia durante a navegação." checked={config.immersive} onChange={(value) => update("immersive", value)} /></div>
                  <div className="section-divider" />
                  <SectionHeading eyebrow="03 · PERFORMANCE" title="Mais rápido desde a primeira abertura." description="Configure o que acontece quando a conexão oscila ou o usuário retorna ao app." />
                  <div className="settings-card card-surface"><SettingRow icon={<Zap size={17} />} title="Cache inteligente" description="Salva recursos essenciais para abrir mais rápido." checked={config.cache} onChange={(value) => update("cache", value)} /><SettingRow icon={<WifiOff size={17} />} title="Página offline" description="Mostra uma tela útil quando não há conexão." checked={config.offlinePage} onChange={(value) => update("offlinePage", value)} /></div>
                </>
              )}

              {activeStep === "navigation" && (
                <>
                  <SectionHeading eyebrow="01 · FLUXO" title="Dê ao usuário um caminho claro." description="Defina a posição da navegação e o comportamento dos links do seu site." />
                  <div className="field-group"><FieldLabel>Barra de navegação</FieldLabel><div className="choice-grid three-cols"><OptionCard active={config.navStyle === "bottom"} icon={<PanelsTopLeft size={18} />} title="Inferior" description="Acesso com o polegar" onClick={() => update("navStyle", "bottom")} /><OptionCard active={config.navStyle === "top"} icon={<LayoutDashboard size={18} />} title="Superior" description="No topo da tela" onClick={() => update("navStyle", "top")} /><OptionCard active={config.navStyle === "none"} icon={<X size={18} />} title="Sem barra" description="Site em foco" onClick={() => update("navStyle", "none")} /></div></div>
                  <div className="section-divider" />
                  <div className="settings-card card-surface"><SettingRow icon={<ArrowUpRight size={17} />} title="Botão voltar" description="Exibe voltar quando há histórico de navegação." checked={config.backButton} onChange={(value) => update("backButton", value)} /><SettingRow icon={<ExternalLink size={17} />} title="Links externos no navegador" description="Abre links que saem do seu domínio fora do app." checked={config.externalLinks === "browser"} onChange={(value) => update("externalLinks", value ? "browser" : "app")} /></div>
                  <div className="field-group field-spaced"><FieldLabel hint="Mantém o login ao reabrir">Sessão do usuário</FieldLabel><div className="settings-card card-surface compact"><SettingRow icon={<ShieldCheck size={17} />} title="Lembrar sessão" description="Usuários não precisam entrar novamente." checked={config.keepSession} onChange={(value) => update("keepSession", value)} /></div></div>
                </>
              )}

              {activeStep === "identity" && (
                <>
                  <SectionHeading eyebrow="01 · PERSONALIDADE" title="Faça o app parecer seu." description="A identidade visual aparece no ícone, na abertura e nos detalhes da experiência." />
                  <div className="form-grid"><label className="input-label">Nome exibido no app<input value={config.appName} onChange={(event) => update("appName", event.target.value)} /></label><label className="input-label">Cor principal<div className="color-input"><input type="color" value={config.primaryColor} onChange={(event) => update("primaryColor", event.target.value)} /><input value={config.primaryColor} onChange={(event) => update("primaryColor", event.target.value)} /></div></label></div>
                  <div className="section-divider" />
                  <SectionHeading eyebrow="02 · TEMA" title="Claro, escuro ou seguindo o sistema?" description="O tema inicial define como a interface será apresentada na primeira abertura." />
                  <div className="choice-grid three-cols"><OptionCard active={config.theme === "system"} icon={<SunMoon size={18} />} title="Sistema" description="Segue o celular" onClick={() => update("theme", "system")} /><OptionCard active={config.theme === "light"} icon={<Sparkles size={18} />} title="Claro" description="Leve e luminoso" onClick={() => update("theme", "light")} /><OptionCard active={config.theme === "dark"} icon={<LockKeyhole size={18} />} title="Escuro" description="Contraste confortável" onClick={() => update("theme", "dark")} /></div>
                  <div className="section-divider" />
                  <div className="upload-brand-card card-surface"><div className="brand-upload-icon">{iconPreviewUrl ? <img src={iconPreviewUrl} alt="Prévia do ícone" /> : <Palette size={20} />}</div><div><strong>Ícone e tela de abertura</strong><p>Selecione imagens reais para incluí-las no pacote gerado{iconFile || splashFile ? "." : "."}</p><div className="brand-file-status">{iconFile ? `Ícone: ${iconFile.name}` : assets.icon ? `Ícone salvo: ${assets.icon.name}` : "Ícone não selecionado"} · {splashFile ? `Splash: ${splashFile.name}` : assets.splash ? `Splash salvo: ${assets.splash.name}` : "Splash não selecionado"}</div></div><div className="brand-upload-actions"><button type="button" className="secondary-button" onClick={() => { setBrandAssetType("icon"); brandInputRef.current?.click(); }}><Plus size={15} /> Ícone</button><button type="button" className="secondary-button" onClick={() => { setBrandAssetType("splash"); brandInputRef.current?.click(); }}><Plus size={15} /> Splash</button></div><input ref={brandInputRef} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(event) => { handleBrandFile(event.target.files?.[0]); event.currentTarget.value = ""; }} /></div>
                </>
              )}

              {activeStep === "distribution" && (
                <>
                  <SectionHeading eyebrow="01 · PUBLICAÇÃO" title="Tudo pronto para sair do papel." description="Confira os dados técnicos antes de gerar os arquivos para as lojas." />
                  <div className="form-grid"><label className="input-label">Identificador do pacote<input value={config.packageName} onChange={(event) => update("packageName", event.target.value)} /><small>Use somente letras minúsculas, pontos e números.</small></label><label className="input-label">Versão atual<input value={config.version} onChange={(event) => update("version", event.target.value)} /><small>Ex.: 1.0.0</small></label></div>
                  <div className="field-group field-spaced"><FieldLabel>Plataforma-alvo</FieldLabel><div className="choice-grid three-cols"><OptionCard active={config.platform === "both"} icon={<PackageCheck size={18} />} title="Android + iOS" description="Mais alcance" onClick={() => update("platform", "both")} /><OptionCard active={config.platform === "android"} icon={<Code2 size={18} />} title="Android" description="Google Play" onClick={() => update("platform", "android")} /><OptionCard active={config.platform === "ios"} icon={<Smartphone size={18} />} title="iOS" description="App Store" onClick={() => update("platform", "ios")} /></div></div>
                  <div className="section-divider" />
                  <SectionHeading eyebrow="02 · CHECKLIST" title="Seu projeto está quase pronto." description="Resolva os itens abaixo para gerar um pacote de distribuição completo." />
                  <div className="checklist-card card-surface"><ChecklistItem done={Boolean(fileName || sourceUrlStatus.valid)} title="Fonte do conteúdo validada" description={fileName || (sourceUrlStatus.valid ? config.sourceUrl : sourceUrlStatus.label)} /><ChecklistItem done={Boolean(config.appName)} title="Nome do aplicativo definido" description={config.appName || "Dê um nome para o app"} /><ChecklistItem done={Boolean(config.packageName)} title="Identificador único configurado" description={config.packageName || "Ex.: br.com.suaempresa.app"} /><ChecklistItem done={Boolean(config.primaryColor)} title="Identidade visual revisada" description={iconFile || assets.icon ? "Cor e ícone configurados" : "Cor configurada; ícone opcional"} /></div>
                  <div className="distribution-note"><ShieldCheck size={18} /><span><strong>Build seguro.</strong> O AppForge valida o pacote e mostra qualquer pendência antes de criar os arquivos.</span></div>
                </>
              )}

              <div className="config-footer"><button type="button" className="secondary-button" onClick={() => void saveConfig()} disabled={saving || loadingProject}><Save size={15} /> {saving ? "Salvando..." : saved ? "Salvo" : "Salvar projeto"}</button><button type="button" className="next-button" onClick={goNext}>Próxima etapa <ChevronRight size={16} /></button></div>
            </section>

            <PreviewPanel config={config} fileName={fileName} iconUrl={iconPreviewUrl || assets.icon?.url} expanded={previewExpanded} onToggleExpanded={setPreviewExpanded} previewRef={previewRef} />
          </div>
        </section>
      </main>
    </div>
    {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </>
  );
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="section-heading"><span className="section-eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>;
}

function ChecklistItem({ done, title, description }: { done: boolean; title: string; description: string }) {
  return <div className="checklist-item"><span className={`checklist-check ${done ? "done" : ""}`}>{done ? <Check size={13} strokeWidth={3} /> : <AlertCircle size={14} />}</span><span><strong>{title}</strong><small>{description}</small></span><ChevronRight size={15} /></div>;
}

function PreviewPanel({ config, fileName, iconUrl, expanded, onToggleExpanded, previewRef }: { config: AppConfig; fileName: string | null; iconUrl?: string; expanded: boolean; onToggleExpanded: (value: boolean) => void; previewRef: React.RefObject<HTMLElement | null> }) {
  const appLabel = config.appName || "Seu aplicativo";
  const deviceClass = config.orientation === "landscape" ? "phone-landscape" : "";
  const [previewView, setPreviewView] = useState<"home" | "content">("home");
  const sourceLabel = fileName || config.sourceUrl || "Fonte não configurada";
  return (
    <aside ref={previewRef} className={`preview-column ${expanded ? "is-expanded" : ""}`}>
      <div className="preview-header"><div><span className="preview-eyebrow"><EyeIcon /> PRÉVIA FUNCIONAL</span><h2>{expanded ? "Teste seu aplicativo." : "Veja antes de gerar."}</h2></div><button type="button" className="icon-button small" aria-label={expanded ? "Fechar prévia" : "Abrir prévia"} onClick={() => onToggleExpanded(!expanded)}>{expanded ? <X size={16} /> : <Maximize2 size={16} />}</button></div>
      <div className={`device-stage ${deviceClass}`} style={{ "--preview-color": config.primaryColor } as React.CSSProperties}>
        <div className="stage-glow" />
        <div className="device-shell">
          <div className="device-speaker" />
          <div className="device-screen">
            <div className="status-bar"><span>9:41</span><span className="status-icons"><WifiIcon /><span>▮▮▮</span><span>▰</span></span></div>
            {config.navStyle === "top" && <PreviewNav top appLabel={appLabel} activeView={previewView} onNavigate={setPreviewView} />}
            <div className="preview-content">
              <div className="preview-site-header"><div className="preview-site-brand">{iconUrl ? <img src={iconUrl} alt="" /> : <span style={{ backgroundColor: config.primaryColor }}>{appLabel.slice(0, 1).toUpperCase()}</span>}<strong>{appLabel}</strong></div><MoreHorizontal size={18} /></div>
              {previewView === "home" ? <><div className="preview-hero"><span className="preview-tag">PRÉVIA DO PROJETO</span><h3>Uma experiência<br /><em>feita para você.</em></h3><p>Fonte configurada: {sourceLabel}</p><button type="button" style={{ backgroundColor: config.primaryColor }} onClick={() => setPreviewView("content")}>Explorar conteúdo <ArrowUpRight size={13} /></button></div><div className="preview-stat-row"><div><strong>{config.platform === "both" ? "2" : "1"}</strong><span>plataforma(s)</span></div><div><strong>{config.version || "—"}</strong><span>versão</span></div><div><strong>{config.cache ? "ON" : "OFF"}</strong><span>cache</span></div></div><div className="preview-card-list"><button type="button" className="mini-card" onClick={() => setPreviewView("content")}><span className="mini-card-icon" style={{ color: config.primaryColor }}><Sparkles size={15} /></span><span><strong>{config.updateMode === "live" ? "Sincronização automática" : "Versão congelada"}</strong><small>{config.updateMode === "live" ? "O site será consultado ao abrir" : "Atualização sob seu controle"}</small></span><ChevronRight size={14} /></button><button type="button" className="mini-card" onClick={() => setPreviewView("content")}><span className="mini-card-icon peach"><FileText size={15} /></span><span><strong>{config.offlinePage ? "Página offline habilitada" : "Modo online"}</strong><small>{config.orientation === "user" ? "Orientação automática" : config.orientation === "portrait" ? "Retrato fixo" : "Paisagem fixa"}</small></span><ChevronRight size={14} /></button></div></> : <div className="preview-detail"><button type="button" onClick={() => setPreviewView("home")}><ChevronRight size={14} /> Voltar</button><h3>{appLabel}</h3><p>Esta tela representa o conteúdo carregado de <strong>{sourceLabel}</strong>.</p><p>Links externos: {config.externalLinks === "browser" ? "navegador" : "dentro do app"}. Botão voltar: {config.backButton ? "ativo" : "desativado"}.</p></div>}
            </div>
            {config.navStyle === "bottom" && <PreviewNav appLabel={appLabel} activeView={previewView} onNavigate={setPreviewView} />}
            <div className="home-indicator" />
          </div>
        </div>
        <div className="preview-badge"><span className="preview-live-dot" /> Atualização em tempo real</div>
      </div>
      <div className="preview-toolbar"><div className="toolbar-platform"><Smartphone size={15} /><span>{config.orientation === "user" ? "Responsivo" : config.orientation === "portrait" ? "Retrato fixo" : "Paisagem fixa"}</span></div><span className="toolbar-divider" /><div className="toolbar-platform"><Cloud size={15} /><span>{fileName ? "Arquivo selecionado" : "URL validada"}</span></div></div>
      <div className="preview-summary"><div><span className="summary-icon"><RefreshCw size={16} /></span><span><strong>{config.updateMode === "live" ? "Sincronização automática" : "Versão controlada"}</strong><small>{config.updateMode === "live" ? "Configurada para consultar a fonte" : "Você escolhe quando publicar"}</small></span></div><ChevronRight size={16} /></div>
    </aside>
  );
}

function PreviewNav({ top = false, appLabel, activeView, onNavigate }: { top?: boolean; appLabel: string; activeView: "home" | "content"; onNavigate: (view: "home" | "content") => void }) {
  return <div className={`preview-nav ${top ? "top-nav" : ""}`}>{top ? <><strong>{appLabel}</strong><button type="button" className="nav-menu" onClick={() => onNavigate(activeView === "home" ? "content" : "home")}><MoreHorizontal size={15} /></button></> : <><button type="button" className={activeView === "home" ? "nav-active" : ""} onClick={() => onNavigate("home")}><LayoutDashboard size={15} /><small>Início</small></button><button type="button" className={activeView === "content" ? "nav-active" : ""} onClick={() => onNavigate("content")}><FileText size={15} /><small>Conteúdo</small></button><button type="button" onClick={() => onNavigate("content")}><HeartIcon /><small>Favoritos</small></button><button type="button" onClick={() => onNavigate("content")}><Settings2 size={15} /><small>Ajustes</small></button></>}</div>;
}

function validateSourceUrl(value: string) {
  if (!value.trim()) return { valid: false, label: "Informe uma URL" };
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return { valid: false, label: "Use http ou https" };
    return { valid: true, label: "URL válida" };
  } catch {
    return { valid: false, label: "URL inválida" };
  }
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

function safeFileName(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/^-+/, "").slice(0, 120) || "arquivo";
}

function downloadBlob(data: BlobPart | Uint8Array, fileName: string, type: string) {
  const blob = new Blob([data as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function createRuntimeHtml(config: AppConfig, fileName: string | null, sourcePath: string | null) {
  const source = config.sourceUrl
    ? `<iframe src="${escapeHtml(config.sourceUrl)}" title="${escapeHtml(config.appName)}" allow="fullscreen"></iframe>`
    : `<section class="file-source"><strong>${escapeHtml(fileName || "Projeto importado")}</strong><p>Os arquivos foram incluídos neste pacote. Abra o arquivo de origem na pasta <code>source/</code> para continuar a edição.</p></section>`;
  const configJson = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${config.primaryColor}"><title>${escapeHtml(config.appName)}</title><style>:root{color-scheme:${config.theme === "system" ? "light dark" : config.theme}}*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:system-ui,sans-serif;background:#f7f8fc;color:#182034}body{display:flex;flex-direction:column;${config.orientation === "portrait" ? "min-width:320px;" : ""}}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;background:${config.primaryColor};color:white}header strong{font-size:14px}header button{border:1px solid rgba(255,255,255,.4);border-radius:7px;padding:6px 9px;color:white;background:transparent;cursor:pointer}main{flex:1;min-height:calc(100vh - 50px);display:grid;place-items:stretch}iframe{width:100%;height:calc(100vh - 50px);border:0;background:white}.file-source{max-width:560px;align-self:center;margin:32px auto;padding:28px;border:1px solid #e4e7ef;border-radius:14px;background:white;line-height:1.6}.file-source p{color:#687189;font-size:14px}.file-source code{color:${config.primaryColor}}</style></head><body><header><strong>${escapeHtml(config.appName)}</strong><button id="fullscreen" type="button">Tela cheia</button></header><main>${source}</main><script>const APPFORGE_CONFIG=${configJson};document.getElementById('fullscreen').addEventListener('click',()=>document.documentElement.requestFullscreen?.());if(${Boolean(config.cache || config.offlinePage)}&&'serviceWorker' in navigator){navigator.serviceWorker.register('./service-worker.js').catch(()=>{});}</script></body></html>`;
}

function createPackageReadme(config: AppConfig, fileName: string | null) {
  return `# ${config.appName}\n\nPacote gerado pelo AppForge em ${new Date().toLocaleString("pt-BR")} .\n\n- Fonte: ${fileName || config.sourceUrl}\n- Plataforma configurada: ${config.platform}\n- Orientação: ${config.orientation}\n- Cache: ${config.cache ? "habilitado" : "desabilitado"}\n- Página offline: ${config.offlinePage ? "habilitada" : "desabilitada"}\n\nAbra o arquivo index.html em um servidor estático para executar o wrapper.`;
}

function createServiceWorker(offlinePage: boolean) {
  return `const CACHE_NAME = 'appforge-static-v1';\nself.addEventListener('install', event => { event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(['./','./index.html'${offlinePage ? ",'./offline.html'" : ""}]))); self.skipWaiting(); });\nself.addEventListener('activate', event => { event.waitUntil(self.clients.claim()); });\nself.addEventListener('fetch', event => { event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then(response => response || caches.match('./offline.html')))); });`;
}

function createOfflinePage(appName: string) {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(appName)} offline</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;background:#f7f8fc;color:#182034"><main><h1>Você está offline</h1><p>O conteúdo salvo de ${escapeHtml(appName)} será exibido quando a conexão voltar.</p></main></body></html>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] || character);
}

function LayersMark() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>; }
function EyeIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.1 12s3.5-6 9.9-6 9.9 6 9.9 6-3.5 6-9.9 6-9.9-6-9.9-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>; }
function WifiIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12.5a11 11 0 0 1 14 0"/><path d="M8.5 16a5.5 5.5 0 0 1 7 0"/><path d="M12 19h.01"/></svg>; }
function HeartIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 8.6c0 5.3-8.8 10.4-8.8 10.4S3.2 13.9 3.2 8.6A4.5 4.5 0 0 1 12 6.3a4.5 4.5 0 0 1 8.8 2.3Z"/></svg>; }

export default Home;
