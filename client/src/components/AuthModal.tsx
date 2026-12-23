import { useState, type FormEvent } from "react";
import { Chrome, Eye, EyeOff, Loader2, LockKeyhole, Mail, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { useFirebaseAuth } from "@/contexts/FirebaseAuthContext";

type AuthMode = "login" | "signup";

function firebaseErrorMessage(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  const messages: Record<string, string> = {
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/invalid-email": "Digite um e-mail válido.",
    "auth/email-already-in-use": "Este e-mail já está cadastrado.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/popup-closed-by-user": "A janela do Google foi fechada antes de concluir.",
    "auth/popup-blocked": "O navegador bloqueou a janela. Permita pop-ups e tente novamente.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente novamente.",
    "auth/network-request-failed": "Não foi possível conectar ao Firebase. Verifique sua internet.",
  };
  return messages[code] ?? "Não foi possível concluir. Confira os dados e tente novamente.";
}

export default function AuthModal({ onClose }: { onClose: () => void }) {
  const { signInWithGoogle, signInWithEmail, createAccount, resetPassword } = useFirebaseAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await signInWithEmail(email.trim(), password);
      else await createAccount(email.trim(), password);
      toast.success(mode === "login" ? "Login realizado" : "Conta criada", { description: "Sua sessão está ativa no AppForge." });
      onClose();
    } catch (authError) {
      setError(firebaseErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  };

  const googleLogin = async () => {
    setError("");
    setBusy(true);
    try {
      await signInWithGoogle();
      toast.success("Login realizado com Google", { description: "Sua sessão está ativa no AppForge." });
      onClose();
    } catch (authError) {
      setError(firebaseErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  };

  const forgotPassword = async () => {
    if (!email.trim()) {
      setError("Digite seu e-mail para receber o link de recuperação.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await resetPassword(email.trim());
      toast.success("Link enviado", { description: "Confira sua caixa de entrada para redefinir a senha." });
    } catch (authError) {
      setError(firebaseErrorMessage(authError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" className="auth-close" aria-label="Fechar login" onClick={onClose}><X size={18} /></button>
        <div className="auth-brand"><span className="auth-brand-mark"><LayersMark /></span><span>AppForge</span></div>
        <div className="auth-heading"><span className="auth-kicker">SUA CONTA</span><h2 id="auth-title">{mode === "login" ? "Entre para continuar." : "Crie seu workspace."}</h2><p>{mode === "login" ? "Sincronize seus projetos e continue de onde parou." : "Salve seus projetos na nuvem e acesse de qualquer dispositivo."}</p></div>
        <div className="auth-tabs"><button type="button" className={mode === "login" ? "is-active" : ""} onClick={() => { setMode("login"); setError(""); }}>Entrar</button><button type="button" className={mode === "signup" ? "is-active" : ""} onClick={() => { setMode("signup"); setError(""); }}>Criar conta</button></div>
        <button type="button" className="google-button" onClick={googleLogin} disabled={busy}><Chrome size={17} /> Continuar com Google</button>
        <div className="auth-separator"><span>ou use seu e-mail</span></div>
        <form onSubmit={submit} className="auth-form">
          <label className="auth-input-label"><span><Mail size={14} /> E-mail</span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" required /></label>
          <label className="auth-input-label"><span><LockKeyhole size={14} /> Senha</span><span className="password-input"><input type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" minLength={6} required /><button type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShowPassword((current) => !current)}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></span></label>
          {mode === "login" && <button type="button" className="forgot-button" onClick={forgotPassword} disabled={busy}>Esqueci minha senha</button>}
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button type="submit" className="auth-submit" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : <UserRound size={16} />}{busy ? "Aguarde..." : mode === "login" ? "Entrar no AppForge" : "Criar minha conta"}</button>
        </form>
        <small className="auth-terms">Ao continuar, você concorda com os termos de uso do AppForge.</small>
      </section>
    </div>
  );
}

function LayersMark() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>; }
