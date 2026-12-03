import { useState } from 'preact/hooks';
import { Compass, Zap, Users, Lock } from 'lucide-preact';
import { ProfileForm } from '../ui/ProfileForm';
import { addProfile } from '../lib/store';
import { go } from '../lib/router';
import { Logo } from '../ui/Logo';

export function Onboarding() {
  const [step, setStep] = useState(0);
  return (
    <main class="onb page" key={step}>
      {step === 0 && <>
        <Logo size={84} />
        <h1>Human Design Chart</h1>
        <p>Dein persönlicher Bodygraph – exakt berechnet, verständlich erklärt und ganz auf deinem Gerät.</p>
        <button class="btn primary block" type="button" style={{ marginTop: 28 }} onClick={() => setStep(1)}>Los geht’s</button>
      </>}
      {step === 1 && <>
        <h1>Was ist Human Design?</h1>
        <p>Ein System zur Selbstreflexion aus Astrologie, I Ging, Kabbala und Chakren. Aus Geburtsdatum, -zeit und -ort entsteht dein Bodygraph.</p>
        <div class="points">
          <div><Zap /><span><b>Energietyp & Strategie</b><br /><span class="text2">wie du am leichtesten handelst</span></span></div>
          <div><Compass /><span><b>Autorität</b><br /><span class="text2">wie du gute Entscheidungen triffst</span></span></div>
          <div><Users /><span><b>Profil, Zentren, Kanäle</b><br /><span class="text2">deine festen Themen und Talente</span></span></div>
          <div><Lock /><span><b>Privat</b><br /><span class="text2">kein Konto, keine Cloud, keine KI</span></span></div>
        </div>
        <p class="muted" style={{ fontSize: 'var(--fs-xs)' }}>Human Design ist ein spirituelles Modell und wissenschaftlich nicht belegt.</p>
        <button class="btn primary block" type="button" onClick={() => setStep(2)}>Mein Chart erstellen</button>
      </>}
      {step === 2 && <>
        <h1>Deine Geburtsdaten</h1>
        <p>Je genauer die Uhrzeit, desto genauer dein Chart. Sie steht meist in der Geburtsurkunde.</p>
        <ProfileForm extras={false} submitLabel="Chart berechnen" onSubmit={(v) => { addProfile({ ...v, name: v.name || 'Ich' }, true); go('chart'); }} />
      </>}
      <div class="steps" aria-label={`Schritt ${step + 1} von 3`}>{[0, 1, 2].map((i) => <i key={i} class={i === step ? 'on' : ''} />)}</div>
      {step > 0 && <button class="btn ghost" type="button" onClick={() => setStep(step - 1)} style={{ marginTop: 8 }}>Zurück</button>}
    </main>
  );
}
