import { useCallback, useEffect, useState } from "react";
import { api, getSession } from "../lib/api";
import { go } from "../lib/nav";
import { logout, sync, useSyncState } from "../lib/store";
import { bytes, fcfa, planName, type Plan, type Usage } from "../lib/types";
import { SubscriptionCard, Topup } from "./Subscription";
import { LangSwitch, locale, tr } from "../lib/i18n";

/** Une jauge : ce qui est utilisé, sur ce qui est permis. Passe à l'orange à 80 %, au rouge à 100 %. */
function Meter({ label, used, limit, format = String }: { label: string; used: number; limit: number | null; format?: (n: number) => string }) {
  const ratio = limit ? Math.min(1, used / limit) : 0;
  const level = ratio >= 1 ? "full" : ratio >= 0.8 ? "high" : "";
  return (
    <div className="meter">
      <div className="meter-head">
        <span>{label}</span>
        <strong>{limit ? tr("{used} sur {limit}", { used: format(used), limit: format(limit) }) : format(used)}</strong>
      </div>
      {limit ? <div className={`bar ${level}`}><div style={{ width: `${Math.max(2, ratio * 100)}%` }} /></div> : <span className="muted small">{tr("Illimité")}</span>}
      {level === "full" && <span className="error small">{tr("Limite atteinte")}</span>}
    </div>
  );
}

/** Mon compte : mon offre, mes compteurs de consommation, les autres offres, me déconnecter. */
export function Account() {
  const session = getSession();
  const { pending, online } = useSyncState();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);

  const reload = useCallback(() => {
    api<Usage>("/account/usage").then(setUsage).catch(() => setUsage(null));
    api<Plan[]>("/plans").then(setPlans).catch(() => setPlans([]));
    void sync(); // met à jour l'offre affichée partout (colonne, bandeau)
  }, []);
  useEffect(() => {
    api<Usage>("/account/usage").then(setUsage).catch(() => setUsage(null));
    api<Plan[]>("/plans").then(setPlans).catch(() => setPlans([]));
  }, [pending]);

  if (!session) return null;

  function quit() {
    if (pending && !window.confirm(tr("{pending} élément(s) ne sont pas encore envoyés. Ils resteront sur cet appareil. Se déconnecter ?", { pending }))) return;
    logout();
    go("/");
  }

  return (
    <main>
      <header className="top">
        <button className="back" onClick={() => go("/")} aria-label={tr("Retour")}>‹</button>
        <h1>{tr("Mon compte")}</h1>
      </header>

      <div className="card stack">
        <div className="row between">
          <div className="grow">
            <strong>{session.user.name}</strong>
            <span className="muted">{session.user.login}</span>
          </div>
          <span className="chip plan-chip">{tr("Offre {plan}", { plan: usage?.plan.label ?? planName(session.org) })}</span>
        </div>
      </div>

      {usage ? (
        <>
          <div className="card stack">
            <h2>{tr("Ma consommation")}</h2>
            <Meter label={tr("Photos stockées")} used={usage.storage.used_bytes} limit={usage.storage.limit_bytes} format={bytes} />
            <Meter label={tr("Rapports")} used={usage.reports.used} limit={usage.reports.limit} />
            {(usage.members.limit ?? 2) > 1 && <Meter label={tr("Membres")} used={usage.members.used} limit={usage.members.limit} />}
            <div className="stats">
              <div><strong>{usage.defects}</strong><span>{tr("défauts notés")}</span></div>
              <div><strong>{usage.defects_fixed}</strong><span>{tr("corrigés")}</span></div>
              <div><strong>{usage.photos}</strong><span>{tr("photos")}</span></div>
            </div>
          </div>

          <div className="card stack">
            <h2>{tr("Assistance IA")}</h2>
            <div className="meter-head">
              <span>{tr("Crédit restant")}</span>
              <strong className="balance">{fcfa(Math.max(0, usage.ai.balance_fcfa))}</strong>
            </div>
            <div className="stats">
              <div><strong>{usage.ai.month.calls}</strong><span>{tr("notes classées ce mois")}</span></div>
              <div><strong>{usage.ai.month.spent_fcfa.toLocaleString(locale(), { maximumFractionDigits: 1 })} F</strong><span>{tr("dépensés ce mois")}</span></div>
              <div><strong>{usage.ai.total.spent_fcfa.toLocaleString(locale(), { maximumFractionDigits: 1 })} F</strong><span>{tr("depuis le début")}</span></div>
            </div>
            <span className="muted small">
              {tr("Le crédit sert quand l'IA classe vos notes. À zéro, l'application continue de fonctionner avec un classement plus simple.")}
            </span>
            <Topup enabled={usage.subscription.payments_enabled} onPaid={reload} />
          </div>
        </>
      ) : (
        <p className="muted">{online ? tr("Chargement de votre consommation…") : tr("Vos compteurs s'afficheront au retour de la connexion.")}</p>
      )}

      {plans.length > 0 && usage && <SubscriptionCard plans={plans} onChange={reload} />}

      <div className="card row between">
        <strong>{tr("Langue")}</strong>
        <LangSwitch />
      </div>

      <button className="btn" onClick={() => go("/espace")}>{tr("Mon espace : logo, coordonnées, équipe")}</button>
      {session.user.is_staff && <button className="btn" onClick={() => go("/admin")}>{tr("Administration de la plateforme")}</button>}
      <button className="btn" onClick={quit}>{tr("Se déconnecter")}</button>
    </main>
  );
}
