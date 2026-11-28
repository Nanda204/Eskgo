import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { supabase } from './supabase';

type View = 'home' | 'cards' | 'goals' | 'invoice' | 'assistant';
type Expense = { id: string; name: string; amount: number; category: string; card: string; date: string };
type Card = { id: string; name: string; last: string; limit: number; base: number; due: number };
type Goal = { id: string; name: string; saved: number; target: number; date: string };
type Data = { expenses: Expense[]; cards: Card[]; goals: Goal[]; budget: number; categoryBudgets?: Record<string, number>; name: string; email: string; hidden: boolean };
type Sheet = { type: 'expense' | 'card' | 'goal' | 'editGoal' | 'save' | 'budget' | 'account' | 'logout'; id?: string; category?: string } | null;

const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toISOString().slice(0, 10);
const monthLabel = (month: string) => new Date(`${month}-01T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const incomes = [{ date: today(), amount: 6000, name: 'Salário de referência' }];
const categories = ['Moradia', 'Alimentação', 'Transporte', 'Lazer', 'Assinaturas'];
const colors = ['#BF9DF5', '#F2BC70', '#78CFE0', '#F39DBA', '#C4DB8A'];

const emptyData: Data = {
  expenses: [],
  cards: [],
  goals: [],
  budget: 3200,
  categoryBudgets: {},
  name: 'Usuário',
  email: '',
  hidden: false,
};

const paths: Record<string, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  back: <path d="m14 6-6 6 6 6" />,
  down: <path d="m7 9 5 5 5-5" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  card: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h3" /></>,
  goal: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="m12 12 8-8" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  home: <><path d="m3 10 9-7 9 7v10H3Z" /><path d="M9 20v-7h6v7" /></>,
  bag: <><path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  utensils: <><path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M20 21V3c-4 3-5 8 0 9" /></>,
  ticket: <><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4Z" /><path d="M15 5v3m0 3v2m0 3v3" /></>,
  car: <><path d="m5 9 2-5h10l2 5M3 10h18v8H3Z" /><path d="M6 18v2m12-2v2M6 14h2m8 0h2" /></>,
  play: <><rect x="3" y="4" width="18" height="16" rx="5" /><path d="m10 8 6 4-6 4Z" /></>,
  spark: <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" />,
  check: <path d="m5 12 4 4L19 6" />,
  file: <><path d="M14 3H5v18h14V8Z" /><path d="M14 3v6h5M8 13h8m-8 4h5" /></>,
  shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z" /><path d="m8 12 3 3 5-6" /></>,
  graduation: <><path d="m2 9 10-5 10 5-10 5Z" /><path d="M6 11v6q6 5 12 0v-6M22 9v8" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
  edit: <><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></>,
};

function Icon({ name, className = '', strokeWidth = 1.6 }: { name: string; className?: string; strokeWidth?: number }) {
  return <svg className={`h-5 w-5 shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.bag}</svg>;
}

const control = 'min-h-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] cursor-pointer';
const tileControl = control.replace('rounded-full', 'rounded-2xl');
const input = 'w-full min-h-12 rounded-2xl border border-[#E5E3F0] bg-[#F4F3F8] px-4 text-base text-[#181424] outline-none focus:ring-2 focus:ring-[#5B21B6]';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-2 text-sm text-[#645E78]">{label}{children}</label>;
}

function SheetDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const el = ref.current!;
    const items = () => Array.from(el.querySelectorAll<HTMLElement>('button,input,select')).filter(x => !x.hasAttribute('disabled'));
    items()[0]?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const list = items(), first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm md:items-center md:p-6" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="sheet-title" className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[32px] border border-[#E5E3F0] bg-white p-6 md:max-w-md md:rounded-[32px] md:p-8">
      <div className="mb-7 flex items-center justify-between gap-4"><h2 id="sheet-title" className="text-2xl font-medium tracking-tight">{title}</h2><button aria-label="Fechar" onClick={close} className={`${control} grid w-11 place-items-center bg-[#F4F3F8]`}><Icon name="close" /></button></div>{children}
    </div>
  </div>;
}

function WalletCard({ card, compact = false }: { card: Card; compact?: boolean }) {
  const salary = /sal[aá]rio/i.test(card.name), travel = /viagem/i.test(card.name);
  const appearance = travel ? 'border-[#181424] bg-[#181424] text-[#A3E635]' : salary ? 'border-[#7C3AED] bg-[linear-gradient(115deg,#5B21B6,#7C3AED)] text-white' : 'border-[#E5E3F0] bg-[linear-gradient(115deg,#D8CCFA_0%,#E8DAFA_50%,#BF9DF5_100%)] text-[#181424]';
  return <div className={`relative flex flex-col justify-between overflow-hidden rounded-[26px] border p-6 ${appearance} ${compact ? 'h-44' : 'h-56 md:h-64'}`}>
    <div className="relative z-10 flex items-center justify-between"><Logo light={salary || travel} className="h-8 w-24" /><span className="text-sm">{card.name}</span></div>
    <div className="pointer-events-none absolute -right-8 top-10 h-52 w-52 rounded-full border border-current/15" /><div className="pointer-events-none absolute -right-1 top-16 h-40 w-40 rounded-full border border-current/15" />
    <div className="relative"><div className="mb-3 h-7 w-9 rounded-md border border-current/40 bg-white/10"><div className="mt-3 border-t border-current/40" /></div><div className="flex items-end justify-between"><span className="font-mono text-base tracking-[.15em]">•••• {card.last}</span><span className="text-xl font-bold italic">visa</span></div></div>
  </div>;
}

function Logo({ className = '', light = false }: { className?: string; light?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? <svg role="img" aria-label="eskgo." viewBox="0 0 200 68" className={className}><text x="2" y="49" fontFamily="sans-serif" fontSize="59" fontWeight="700" letterSpacing="-4" fill={light ? '#FFFFFF' : '#140E21'}>eskgo<tspan fill="#5B21B6">.</tspan></text></svg>
    : <img src="/assets/eskgo-logo.png" alt="eskgo." onError={() => setFailed(true)} className={`${className} object-contain ${light ? 'brightness-0 invert' : ''}`} />;
}

function Mascot({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <svg viewBox="0 0 200 240" role="img" aria-label={alt} className={className}><path d="M45 100 40 25 78 52Q100 42 122 52L160 25 155 100Q166 143 140 155L150 220H50L60 155Q34 143 45 100Z" fill="#332747" /><ellipse cx="77" cy="99" rx="12" ry="17" fill="white" /><ellipse cx="123" cy="99" rx="12" ry="17" fill="white" /><circle cx="79" cy="102" r="6" /><circle cx="121" cy="102" r="6" /><path d="m94 125 6 6 6-6" stroke="#D8CCFA" fill="none" strokeWidth="4" /><path d="M60 159h80v54H60Z" fill="#5B21B6" /><text x="73" y="192" fill="white" fontSize="17">eskgo.</text></svg>
    : <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
}

const introSlides = [
  { title: 'Seu dinheiro, sem mistério.', description: 'Registre seus gastos em segundos e tenha clareza total de para onde vai cada centavo.', image: '/assets/mascot-wave.png', alt: 'Mascote gato Eskgo acenando', wave: 'M0 0C110 80 260 45 402 105V430H0Z' },
  { title: 'Cartões sob controle.', description: 'Acompanhe o limite usado e o valor da fatura sem sustos no fim do mês.', image: '/assets/mascot-card.png', alt: 'Mascote gato Eskgo segurando um cartão', wave: 'M0 105Q201 -5 402 115V430H0Z' },
  { title: 'Realize suas metas.', description: 'Defina objetivos claros, acompanhe seu progresso e faça seu dinheiro render mais.', image: '/assets/mascot-goal.png', alt: 'Mascote gato Eskgo com um troféu de metas', wave: 'M0 115C145 65 275 105 402 0V430H0Z' },
];

function Introduction({ finish }: { finish: () => void }) {
  const [step, setStep] = useState(-1);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => setStep(0), 1500);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => { if (step >= 0) heading.current?.focus(); }, [step]);
if (step < 0) return ;
const slide = introSlides[step];
return 
<button onClick={finish} className={${control} absolute right-5 top-4 z-20 px-3 text-sm font-semibold text-[#62596F] focus-visible:ring-[#5B21B6] lg:right-10 lg:top-8 lg:text-white lg:focus-visible:ring-white}>PULAR






{slide.title}
{slide.description}
<button onClick={() => step === 2 ? finish() : setStep(s => s + 1)} aria-label={step === 2 ? 'Concluir apresentação e ir ao login' : Próximo slide, ${step + 2} de 3} className={${control} mt-12 grid h-16 w-16 shrink-0 place-items-center p-1 focus-visible:ring-white} style={{ background: conic-gradient(#A3E635 ${(step + 1) / 3 * 100}%, #A78BCE 0) }}>


Slide {step + 1} de 3

;
}
function Access() {
const [signup, setSignup] = useState(false);
const [name, setName] = useState('');
const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
const [loading, setLoading] = useState(false);
const [errorMsg, setErrorMsg] = useState('');
const accessInput = 'w-full min-h-12 rounded-2xl border border-[#E5E3F0] bg-[#FAF9FC] px-4 text-base text-[#1A1425] placeholder:text-[#6F657D] outline-none focus:ring-2 focus:ring-[#5B21B6]';
async function handleAuth(e: FormEvent) {
e.preventDefault();
setErrorMsg('');
if (!email.trim() || !password.trim()) {
setErrorMsg('Preencha seu e-mail e senha.');
return;
}
if (signup && !name.trim()) {
setErrorMsg('Informe como podemos te chamar.');
return;
}
setLoading(true);
try {
if (signup) {
const { error } = await supabase.auth.signUp({
email: email.trim(),
password: password.trim(),
options: { data: { full_name: name.trim() } },
});
if (error) throw error;
} else {
const { error } = await supabase.auth.signInWithPassword({
email: email.trim(),
password: password.trim(),
});
if (error) throw error;
}
} catch (err: any) {
setErrorMsg(err?.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : err?.message || 'Erro ao autenticar.');
} finally {
setLoading(false);
}
}
return 
MENOS RUÍDO. MAIS CLAREZA.
Seu dinheiro.
Seus planos.
Seu próximo passo.Seu assistente financeiro para grandes conquistas. Tudo começa com você no controle.
{['Entrar', 'Criar conta'].map((label, i) => <button key={label} role="tab" aria-selected={signup === Boolean(i)} onClick={() => { setSignup(Boolean(i)); setErrorMsg(''); }} className={${control} flex-1 px-4 text-sm focus-visible:ring-[#5B21B6] ${signup === Boolean(i) ? 'bg-[#5B21B6] text-white' : 'text-[#62596F]'}}>{label})}
BEM-VINDO AO ESKGO
{signup ? 'Um novo começo.' : 'Bom ter você de volta.'}{signup ? 'Crie espaço para suas próximas conquistas.' : 'Seu dinheiro e seus planos, no mesmo lugar.'}
{errorMsg && {errorMsg}}

{signup && Seu nome<input className={accessInput} value={name} onChange={e => setName(e.target.value)} placeholder="Como podemos te chamar?" autoComplete="name" />}
E-mail<input className={accessInput} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@email.com" autoComplete="email" />
Senha<input className={accessInput} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" minLength={6} autoComplete={signup ? 'new-password' : 'current-password'} />
<button disabled={loading} className={${control} mt-2 flex items-center justify-center gap-3 bg-[#5B21B6] px-5 py-4 font-medium text-white hover:bg-[#4C1D95] focus-visible:ring-[#5B21B6] disabled:opacity-60} type="submit">{loading ? 'Aguarde...' : signup ? 'Criar conta e entrar' : 'Entrar'}



;
}
const demoPurchases = [
{ name: 'Mercado da semana', amount: 186.9, category: 'Alimentação' },
{ name: 'Spotify', amount: 21.9, category: 'Assinaturas' },
{ name: 'Uber · volta para casa', amount: 35.2, category: 'Transporte' },
{ name: 'Restaurante', amount: 76, category: 'Alimentação' },
];
function Invoice({ cards, confirm }: { cards: Card[]; confirm: (items: Omit<Expense, 'id'>[]) => Promise }) {
const [stage, setStage] = useState<'choose' | 'reading' | 'review' | 'done'>('choose');
const [filename, setFilename] = useState('');
const [error, setError] = useState('');
const [selected, setSelected] = useState(demoPurchases.map((, i) => i));
const [cardName, setCardName] = useState(cards[0]?.name || 'Pix / dinheiro');
const [progress, setProgress] = useState(0);
useEffect(() => {
if (stage !== 'reading') return;
const timer = setInterval(() => setProgress(n => Math.min(n + 20, 100)), 250);
const finish = setTimeout(() => setStage('review'), 1500);
return () => { clearInterval(timer); clearTimeout(finish); };
}, [stage]);
function start(file?: File) {
if (file && (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)) { setError('Escolha PDF, JPG, PNG ou WebP de até 10 MB.'); return; }
setError(''); setFilename(file?.name || 'fatura-demonstracao.pdf'); setSelected(demoPurchases.map((, i) => i)); setProgress(0); setStage('reading');
}
const total = selected.reduce((sum, i) => sum + demoPurchases[i].amount, 0);
return 
ESKGO PLUSDa fatura
à clareza.Suas compras organizadas em um só lugar. Você revisa e decide o que entra.{['Escolha PDF ou foto', 'Revise as compras', 'Confirme os lançamentos'].map((s, i) => 0{i + 1}{s})}
Demonstração de leitura inteligente. Os itens selecionados serão salvos de verdade na sua conta.
{stage === 'choose' && <>Vamos organizar sua fatura?Selecione um arquivo para testar o fluxo.Escolher PDF ou fotoPDF, JPG, PNG ou WebP · até 10 MB<input aria-label="Selecionar fatura" className="w-full max-w-64 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-[#D8CCFA] file:p-3 file:text-[#181424]" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => { if (e.target.files?.[0]) start(e.target.files[0]); }} /><button onClick={() => start()} className={${control} mt-6 w-full bg-[#5B21B6] text-white px-5 py-3}>Experimentar com fatura de exemplo</>}
{error && {error}}
{stage === 'reading' && Lendo sua fatura{filename}Extraindo compras da fatura…<button onClick={() => setStage('choose')} className={${control} mt-5 px-5 text-sm text-[#645E78]}>Cancelar}
{stage === 'review' && <>Encontramos {demoPurchases.length} comprasSelecione o que deseja salvar no banco de dados.<select className={input} value={cardName} onChange={e => setCardName(e.target.value)}>{['Pix / dinheiro', ...cards.map(c => c.name)].map(c => {c})}{demoPurchases.map((p, i) => <input type="checkbox" className="h-5 w-5 accent-[#D8CCFA]" checked={selected.includes(i)} onChange={() => setSelected(s => s.includes(i) ? s.filter(n => n !== i) : [...s, i])} />{p.name}{p.category}{money(p.amount)})}{selected.length} selecionadas{money(total)}<button disabled={!selected.length} onClick={async () => { await confirm(selected.map(i => ({ ...demoPurchases[i], date: today(), card: cardName }))); setStage('done'); }} className={${control} w-full bg-[#5B21B6] text-white px-5 py-3 disabled:cursor-not-allowed disabled:bg-stone-400}>Confirmar e salvar compras<button onClick={() => setStage('choose')} className={${control} mt-3 w-full text-sm text-[#645E78]}>Escolher outra fatura</>}
{stage === 'done' && Tudo no seu lugar.{selected.length} compras salvas na sua conta no Supabase.<button onClick={() => setStage('choose')} className={${control} mt-4 w-full bg-[#D8CCFA] px-5 py-3 text-[#181424]}>Testar outra fatura}
;
}
function ChatAvatar({ name }: { name?: string }) {
return <span className={relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border text-sm ${name ? 'border-[#5B21B6] bg-[#5B21B6] text-white' : 'border-[#DDD6FE] bg-[#EDE9FE]'}} aria-label={name ? Avatar de ${name} : 'Avatar do Assistente Eskgo'}>
{name ? name.slice(0, 1).toUpperCase() : }
;
}
function Assistant({ data }: { data: Data }) {
const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; time: string }[]>([]);
const [draft, setDraft] = useState('');
const [pending, setPending] = useState('');
const end = useRef(null);
useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, pending]);
useEffect(() => {
if (!pending) return;
const timer = setTimeout(() => {
const total = data.expenses.reduce((s, e) => s + e.amount, 0);
const food = data.expenses.filter(e => e.category === 'Alimentação').reduce((s, e) => s + e.amount, 0);
const subscriptions = data.expenses.filter(e => e.category === 'Assinaturas').reduce((s, e) => s + e.amount, 0);
const goal = data.goals[0];
const text = /viagem|meta|guardar/i.test(pending) && goal
? Você já guardou ${money(goal.saved)} para ${goal.name}. Faltam ${money(Math.max(goal.target - goal.saved, 0))}. Separando ${money(food * .2 || 150)} por mês, você acelera essa conquista.
: /assinatura/i.test(pending) ? Suas assinaturas registradas somam ${money(subscriptions)} no período. Revendo metade desse valor, você liberaria ${money(subscriptions / 2)} por mês.
: /delivery|alimenta/i.test(pending) ? Você registrou ${money(food)} em Alimentação. Reduzir 20% dessa categoria representaria ${money(food * .2)} extras para seus planos.
: Seus gastos registrados somam ${money(total)}. O teto é ${money(data.budget)}: ${total <= data.budget ? restam ${money(data.budget - total)}:você ultrapassou em ${money(total - data.budget)}}.;
setMessages(m => [...m, { role: 'assistant', text, time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }]); setPending('');
}, 900);
return () => clearTimeout(timer);
}, [pending, data]);
function send(text: string) { if (!text.trim() || pending) return; setMessages(m => [...m, { role: 'user', text: text.trim(), time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }]); setPending(text.trim()); setDraft(''); }
return 
ASSISTENTE ESKGOAnálise inteligente com base nos seus registros reais.

{!messages.length && Seu próximo passo começa com uma boa pergunta.Pergunte sobre o mês, alimentação, assinaturas ou suas metas cadastradas.}
{messages.map((m, i) => <div key={i} className={flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}}>
<ChatAvatar name={m.role === 'user' ? data.name : undefined} />
<div className={min-w-0 max-w-[calc(100%-50px)] overflow-hidden rounded-[22px] p-4 text-sm leading-relaxed [overflow-wrap:anywhere] md:p-5 ${m.role === 'user' ? 'bg-[#5B21B6] text-white' : 'border border-[#E5E3F0] bg-[#F4F3F8] text-[#181424]'}}>{m.text}{m.role === 'user' ? 'Você' : 'Assistente ESKGO'} · {m.time}
)}
{pending && Organizando seus números…}

{['Como está meu mês?', 'Quanto gastei com alimentação?', 'Como guardar mais para a viagem?'].map(q => <button key={q} disabled={Boolean(pending)} onClick={() => send(q)} className={${control} border border-[#E5E3F0] px-4 py-2 text-sm text-[#645E78] disabled:cursor-wait}>{q})}
<form onSubmit={e => { e.preventDefault(); send(draft); }} className="flex gap-2"><input aria-label="Pergunte sobre seu dinheiro" className={${input} min-w-0 flex-1} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Pergunte sobre seu dinheiro" maxLength={500} /><button aria-label="Enviar pergunta" disabled={Boolean(pending) || !draft.trim()} className={${control} grid w-12 shrink-0 place-items-center bg-[#5B21B6] text-white disabled:bg-stone-400}>
;
}
export default function App() {
const [userId, setUserId] = useState<string | null>(null);
const [authReady, setAuthReady] = useState(false);
const [loadingData, setLoadingData] = useState(false);
const [data, setData] = useState(emptyData);
const [view, setView] = useState('home');
const [sheet, setSheet] = useState(null);
const [toast, setToast] = useState('');
const [all, setAll] = useState(false);
const [activeCard, setActiveCard] = useState(0);
const [showIntro, setShowIntro] = useState(() => !localStorage.getItem('eskgo-intro-seen'));
const [selectedMonth, setSelectedMonth] = useState(() => today().slice(0, 7));
const [showCashflow, setShowCashflow] = useState(false);
useEffect(() => {
supabase.auth.getSession().then(({ data: { session } }) => {
setUserId(session?.user?.id ?? null);
setAuthReady(true);
});
const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
setUserId(session?.user?.id ?? null);
});
return () => subscription.unsubscribe();
}, []);
async function loadUserData(uid: string) {
setLoadingData(true);
try {
const [{ data: userResp }, txRes, cardsRes, goalsRes, settingsRes] = await Promise.all([
supabase.auth.getUser(),
supabase.from('transactions').select('').order('date', { ascending: false }).order('created_at', { ascending: false }),
supabase.from('cards').select('').order('created_at', { ascending: true }),
supabase.from('goals').select('').order('created_at', { ascending: true }),
supabase.from('user_settings').select('').eq('user_id', uid).maybeSingle(),
]);
const u = userResp?.user;
const fullName = u?.user_metadata?.full_name || u?.email?.split('@')[0] || 'Usuário';
const mappedExpenses: Expense[] = (txRes.data || []).map((t: any) => ({
id: t.id,
name: t.title,
amount: Number(t.amount),
category: t.category,
card: t.card_name || 'Pix / dinheiro',
date: t.date,
}));
const mappedCards: Card[] = (cardsRes.data || []).map((c: any) => ({
id: c.id,
name: c.name,
last: c.last_digits,
limit: Number(c.limit_amount),
base: Number(c.used_amount),
due: Number(c.due_day),
}));
const mappedGoals: Goal[] = (goalsRes.data || []).map((g: any) => ({
id: g.id,
name: g.title,
saved: Number(g.current_amount),
target: Number(g.target_amount),
date: g.target_date || '2027-12-01',
}));
setData({
expenses: mappedExpenses,
cards: mappedCards,
goals: mappedGoals,
budget: settingsRes.data ? Number(settingsRes.data.budget) : 3200,
categoryBudgets: settingsRes.data?.category_budgets || {},
hidden: settingsRes.data?.hidden ?? false,
name: fullName,
email: u?.email || '',
});
} catch {
setToast('Erro ao carregar dados do banco.');
} finally {
setLoadingData(false);
}
}
useEffect(() => {
if (userId) loadUserData(userId);
else setData(emptyData);
}, [userId]);
useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(''), 4000); return () => clearTimeout(timer); } }, [toast]);
const monthExpenses = data.expenses.filter(e => e.date.startsWith(selectedMonth)).sort((a, b) => b.date.localeCompare(a.date));
const total = monthExpenses.reduce((a, e) => a + e.amount, 0);
const incomeTotal = incomes.filter(e => e.date.startsWith(selectedMonth)).reduce((sum, e) => sum + e.amount, 0);
const months = [...new Set([today().slice(0, 7), ...data.expenses.map(e => e.date.slice(0, 7)), ...[0, 1, 2].map(i => {
const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')};
})])].sort().reverse();
const previousDate = new Date(${selectedMonth}-01T12:00:00); previousDate.setMonth(previousDate.getMonth() - 1);
const previousMonth = ${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')};
const previousTotal = data.expenses.filter(e => e.date.startsWith(previousMonth)).reduce((sum, e) => sum + e.amount, 0);
const difference = previousTotal ? Math.round((total / previousTotal - 1) * 100) : null;
const totalSaved = data.goals.reduce((a, g) => a + g.saved, 0);
const balance = 6000 - data.expenses.reduce((sum, e) => sum + e.amount, 0) - totalSaved;
const sums = categories.map(category => monthExpenses.filter(e => e.category === category).reduce((a, e) => a + e.amount, 0));
const cardTotal = (c: Card) => c.base + data.expenses.filter(e => e.card === c.name).reduce((a, e) => a + e.amount, 0);
const card = data.cards[activeCard] || data.cards[0];
const goal = data.goals[0];
const notify = (message: string) => { setSheet(null); setToast(message); };
const changeView = (v: View) => { setView(v); window.scrollTo({ top: 0, behavior: 'smooth' }); };
const percent = (g: Goal) => g.target ? Math.round(g.saved / g.target * 100) : 0;
async function submit(e: FormEvent) {
e.preventDefault();
if (!userId) return;
const f = new FormData(e.currentTarget);
const text = (key: string) => String(f.get(key) || '').trim();
const amount = Number(text('amount').replace(',', '.'));
try {
if (sheet?.type === 'expense') {
const payload = {
user_id: userId,
title: text('name'),
amount,
type: 'expense',
category: text('category'),
card_name: text('card'),
date: text('date'),
};
if (sheet.id) {
const { error } = await supabase.from('transactions').update(payload).eq('id', sheet.id);
if (error) throw error;
} else {
const { error } = await supabase.from('transactions').insert(payload);
if (error) throw error;
}
setSelectedMonth(payload.date.slice(0, 7));
} else if (sheet?.type === 'card') {
const name = text('name');
if (data.cards.some(c => c.id !== sheet.id && c.name.toLowerCase() === name.toLowerCase())) {
setToast('Escolha um apelido diferente para o cartão.');
return;
}
const previousName = data.cards.find(c => c.id === sheet.id)?.name;
const payload = {
user_id: userId,
name,
last_digits: text('last'),
limit_amount: amount,
used_amount: Number(text('base')),
due_day: Number(text('due')),
};
if (sheet.id) {
const { error } = await supabase.from('cards').update(payload).eq('id', sheet.id);
if (error) throw error;
if (previousName && previousName !== name) {
await supabase.from('transactions').update({ card_name: name }).eq('user_id', userId).eq('card_name', previousName);
}
} else {
const { error } = await supabase.from('cards').insert(payload);
if (error) throw error;
}
} else if (sheet?.type === 'goal') {
const { error } = await supabase.from('goals').insert({
user_id: userId,
title: text('name'),
target_amount: amount,
current_amount: 0,
target_date: text('date'),
});
if (error) throw error;
} else if (sheet?.type === 'editGoal' && sheet.id) {
const { error } = await supabase.from('goals').update({
title: text('name'),
target_amount: amount,
target_date: text('date'),
}).eq('id', sheet.id);
if (error) throw error;
} else if (sheet?.type === 'save' && sheet.id) {
const currentGoal = data.goals.find(g => g.id === sheet.id);
if (!currentGoal) return;
const { error } = await supabase.from('goals').update({
current_amount: currentGoal.saved + amount,
}).eq('id', sheet.id);
if (error) throw error;
} else if (sheet?.type === 'budget') {
const category = sheet.category;
const nextBudget = category ? data.budget : amount;
const nextCatBudgets = category ? { ...data.categoryBudgets, [category]: amount } : (data.categoryBudgets || {});
const { error } = await supabase.from('user_settings').upsert({
user_id: userId,
budget: nextBudget,
category_budgets: nextCatBudgets,
hidden: data.hidden,
});
if (error) throw error;
} else if (sheet?.type === 'account') {
const newName = text('name');
const { error } = await supabase.auth.updateUser({ data: { full_name: newName } });
if (error) throw error;
}
await loadUserData(userId);
notify('Salvo com sucesso no Supabase!');
} catch (err: any) {
setToast(err?.message || 'Erro ao salvar no banco de dados.');
}
}
async function deleteExpense(id: string) {
if (!userId) return;
const { error } = await supabase.from('transactions').delete().eq('id', id);
if (error) { setToast('Erro ao apagar compra.'); return; }
await loadUserData(userId);
notify('Compra apagada com sucesso.');
}
async function deleteCard(id: string) {
if (!userId) return;
const { error } = await supabase.from('cards').delete().eq('id', id);
if (error) { setToast('Erro ao apagar cartão.'); return; }
setActiveCard(0);
await loadUserData(userId);
notify('Cartão removido.');
}
async function deleteGoal(id: string) {
if (!userId) return;
const { error } = await supabase.from('goals').delete().eq('id', id);
if (error) { setToast('Erro ao apagar meta.'); return; }
await loadUserData(userId);
notify('Meta removida.');
}
async function toggleHidden() {
if (!userId) return;
const nextHidden = !data.hidden;
setData(d => ({ ...d, hidden: nextHidden }));
await supabase.from('user_settings').upsert({
user_id: userId,
budget: data.budget,
category_budgets: data.categoryBudgets || {},
hidden: nextHidden,
});
}
const edited = data.expenses.find(e => e.id === sheet?.id);
const editedCard = data.cards.find(c => c.id === sheet?.id);
const editedGoal = data.goals.find(g => g.id === sheet?.id);
const sectionTitle = (title: string, action?: ReactNode) => {title}{action};
const link = (label: string, action: () => void) => <button onClick={action} className={${control} flex items-center gap-2 px-1 text-sm text-[#5B21B6]}>{label};
const goalRow = (g: Goal) => 
<button onClick={() => setSheet({ type: 'save', id: g.id })} className={${tileControl} flex min-w-0 flex-1 items-center gap-4 py-2 text-left}>
<Icon name={/reserva/i.test(g.name) ? 'shield' : /curso/i.test(g.name) ? 'graduation' : /carro/i.test(g.name) ? 'car' : 'goal'} />
{g.name}{percent(g)}%<span className="block h-full rounded-full bg-[#A3E635]" style={{ width: ${Math.min(percent(g), 100)}% }} />

<button aria-label={Editar meta ${g.name}} onClick={() => setSheet({ type: 'editGoal', id: g.id })} className={${control} grid h-10 w-10 shrink-0 place-items-center bg-[#F4F3F8] text-[#645E78] hover:text-[#5B21B6]}>
;
if (!authReady) return ;
if (showIntro) return <Introduction finish={() => { localStorage.setItem('eskgo-intro-seen', '1'); setShowIntro(false); window.scrollTo(0, 0); }} />;
if (!userId) return ;
return 
<button aria-label="Eskgo, início" onClick={() => changeView('home')} className={${control} grid place-items-center}>

{([['home', 'Visão geral'], ['cards', 'Cartões'], ['goals', 'Metas']] as const).map(([v, label]) => <button key={v} aria-current={view === v ? 'page' : undefined} onClick={() => changeView(v)} className={${control} px-6 text-sm ${view === v ? 'bg-[#5B21B6] text-white' : 'text-[#645E78] hover:bg-[#F4F3F8]'}}>{label})}

<button onClick={() => setSheet({ type: 'account' })} aria-label="Abrir conta" className={${control} flex items-center gap-3 text-left}>
Bom ter você aquiOlá, {data.name}✳
{data.name.slice(0, 1).toUpperCase()}





{view === 'home' ? 'SEU DINHEIRO, COM CLAREZA' : view === 'invoice' || view === 'assistant' ? 'ESKGO PLUS' : 'CADA PASSO CONTA'}{view === 'home' ? 'Tudo sob seu controle.' : view === 'cards' ? 'Sua carteira.' : view === 'invoice' ? 'Uma fatura, menos dúvidas.' : view === 'assistant' ? 'Vamos falar de dinheiro.' : 'Planos que saem do papel.'}
{view === 'home' ? {loadingData ? 'Sincronizando...' : 'Conectado ao Supabase'} : <button onClick={() => changeView(view === 'assistant' ? 'goals' : 'home')} className={${control} flex shrink-0 items-center gap-1 px-3 text-sm text-[#645E78]}>{view === 'assistant' ? 'Metas' : 'Início'}}
{view === 'home' && <>
<Logo className="h-8
w-24" /><button onClick={() => changeView('assistant')} aria-label="Seu Assistente: abrir conversa sobre suas finanças" className={${control} flex items-center gap-2 bg-[#5B21B6] px-4 text-sm font-medium text-white hover:bg-[#4C1D95]}>Seu Assistente
{showCashflow ? 'Entradas vs. Saídas do mês' : 'Saldo atual'}<button aria-label={data.hidden ? 'Mostrar valores' : 'Ocultar valores'} aria-pressed={data.hidden} onClick={toggleHidden} className={${control} grid w-11 place-items-center}>
{showCashflow ? ↙ Entradas{data.hidden ? 'R$ •••' : money(incomeTotal)}↗ Saídas{data.hidden ? 'R$ •••' : money(total)} : {data.hidden ? 'R$ •••••' : money(balance)}}

{showCashflow ? monthLabel(selectedMonth) : 'Mais clareza. Mais possibilidades.'}<button aria-label={showCashflow ? 'Ver saldo atual' : 'Ver entradas e saídas do mês'} aria-pressed={showCashflow} onClick={() => setShowCashflow(v => !v)} className={${control} grid h-11 w-11 shrink-0 place-items-center border border-[#5B21B6]/20 bg-white/30}><Icon name="arrow" className={showCashflow ? 'rotate-180' : ''} />
ESTE MÊSSelecionar mês dos registros<select value={selectedMonth} onChange={e => { setSelectedMonth(e.target.value); setAll(false); }} className={${control} max-w-full appearance-none border border-[#E5E3F0] bg-[#F4F3F8] pl-3 pr-8 text-sm text-[#645E78]}>{months.map(m => {monthLabel(m)})}
{money(total)}{difference !== null && {difference <= 0 ? '↘' : '↗'} {Math.abs(difference)}% {difference <= 0 ? 'menos' : 'mais'}}
em gastos registrados · {previousTotal ? 'vs. mês anterior' : 'sem registros no mês anterior'}
<div className="my-6 flex h-3.5 gap-1 overflow-hidden rounded-full bg-[#F4F3F8]" role="img" aria-label={Gastos por categoria: ${categories.map((c, i) => c {money(sums[i])}).join(', ')}}>{sums.map((s, i) => <span key={i} style={{ width: ${total ? s / total * 100 : 0}%, backgroundColor: colors[i] }} />)}
{categories.map((c, i) => <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[i] }} />{c}{total ? Math.round(sums[i] / total * 100) : 0}%)}


{[['plus', 'Adicionar', () => setSheet({ type: 'expense' })], ['file', 'Fatura', () => changeView('invoice')], ['card', 'Cartões', () => changeView('cards')], ['goal', 'Metas', () => changeView('goals')]].map(([icon, label, action], i) => <button key={String(label)} onClick={action as () => void} className={${control} flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-[22px] px-2 text-sm md:flex-row md:gap-3 ${i === 0 ? 'bg-[#5B21B6] font-medium text-white hover:bg-[#4C1D95]' : 'border border-[#E5E3F0] bg-white hover:bg-[#F4F3F8]'}}>{String(label)})}

{sectionTitle('Últimas transações', monthExpenses.length > 4 ? link(all ? 'Ver menos' : 'Ver todas', () => setAll(!all)) : undefined)}
REGISTROS DO MÊS (TOQUE PARA EDITAR OU EXCLUIR)
{monthExpenses.length === 0 && Nenhum gasto registrado em {monthLabel(selectedMonth)}.
Clique em Adicionar acima para criar seu primeiro lançamento!}
{(all ? monthExpenses : monthExpenses.slice(0, 4)).map(e => <button key={e.id} onClick={() => setSheet({ type: 'expense', id: e.id })} className={${control} flex w-full items-center gap-4 rounded-none border-b border-[#E5E3F0] py-4 text-left last:border-b-0 hover:bg-[#F4F3F8]}>
<Icon name={e.category === 'Alimentação' ? 'utensils' : e.category === 'Lazer' ? 'ticket' : e.category === 'Transporte' ? 'car' : e.category === 'Moradia' ? 'home' : e.category === 'Assinaturas' ? 'play' : 'bag'} />
{e.name}{e.category} · {e.card}− {money(e.amount)}{new Date(e.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
)}
{sectionTitle('Seus cartões', <button aria-label="Abrir cartões" onClick={() => changeView('cards')} className={${control} grid w-11 place-items-center text-[#645E78]}>)}
{card ? <>
<button aria-label="Ver carteira" onClick={() => changeView('cards')} className={${control} relative mb-5 block w-full pt-3 text-left}>
Fatura atual{money(cardTotal(card))}
</> : Nenhum cartão cadastrado ainda.<button onClick={() => setSheet({ type: 'card' })} className={${control} bg-[#5B21B6] px-5 text-sm text-white}>+ Novo cartão}
Sua próxima conquista
{goal ? <>
<div className="grid h-28 w-28 place-items-center rounded-full" style={{ background: conic-gradient(#A3E635 ${Math.min(percent(goal), 100)}%, #E5E3F0 0) }}>{percent(goal)}%
{goal.name}{money(goal.saved)} guardados{link('Ver metas', () => changeView('goals'))}
</> : Você ainda não criou nenhuma meta.<button onClick={() => setSheet({ type: 'goal' })} className={${control} bg-[#5B21B6] px-5 text-sm text-white}>+ Criar meta}


</>}
{view === 'cards' && 
{data.cards.length > 0 ? <>
{data.cards.map((c, i) => <button aria-pressed={activeCard === i} onClick={() => setActiveCard(i)} key={c.id} className={${control} px-5 text-sm ${activeCard === i ? 'bg-[#5B21B6] text-white' : 'bg-[#F4F3F8] text-[#645E78]'}}>{c.name})}
<button aria-label="Trocar cartão da frente" className={${control} relative w-full pt-6 text-left} onClick={() => setActiveCard((activeCard + 1) % data.cards.length)}>
Toque na pilha para trocar o cartão
{link('Editar cartão', () => setSheet({ type: 'card', id: card.id }))}{link('Novo cartão', () => setSheet({ type: 'card' }))}
</> : Adicione seu primeiro cartão para acompanhar limites e faturas.<button onClick={() => setSheet({ type: 'card' })} className={${control} bg-[#5B21B6] px-6 text-sm font-medium text-white}>+ Adicionar cartão}
{card && Fatura atual · {card.name}{money(cardTotal(card))}<div className="h-full rounded-full bg-[#A3E635]" style={{ width: ${Math.min(cardTotal(card) / card.limit * 100, 100)}% }} />{Math.round(cardTotal(card) / card.limit * 100)}% do limite usado{money(card.limit)}Vence em {card.due} diasAs faturas são calculadas automaticamente com os gastos vinculados a este cartão.}
{data.cards.length > 0 && {sectionTitle('Próximas faturas')}{data.cards.map(c => <button key={c.id} onClick={() => setSheet({ type: 'card', id: c.id })} className="flex w-full min-w-0 items-center gap-3 border-b border-[#E5E3F0] py-5 text-left last:border-b-0 hover:bg-[#F4F3F8]">
<span className={grid h-9 w-9 shrink-0 place-items-center rounded-xl ${/sal[aá]rio/i.test(c.name) ? 'bg-[#5B21B6] text-white' : /viagem/i.test(c.name) ? 'bg-[#181424] text-[#A3E635]' : 'bg-[#EDE9FE] text-[#5B21B6]'}}>
{c.name}•• {c.last}{money(cardTotal(c))}Em {c.due} dias
)}}
}
{view === 'goals' && 
{sectionTitle('Seu mês', link('Ajustar teto', () => setSheet({ type: 'budget' })))}Ainda pode gastar{money(Math.max(data.budget - total, 0))}de {money(data.budget)} planejados{total > data.budget ?  · ${money(total - data.budget)} acima do teto : ''}<div className="h-full bg-[#A3E635]" style={{ width: ${Math.min(total / data.budget * 100, 100)}% }} />{categories.map((c, i) => {
const ceiling = data.categoryBudgets?.[c] || [1400, 920, 250, 400, 230][i];
return <button key={c} onClick={() => setSheet({ type: 'budget', category: c, id: String(i) })} className={${tileControl} min-w-0 overflow-hidden border border-[#E5E3F0] bg-white p-4 text-left}>{c}{Math.round(sums[i] / ceiling * 100)}%{money(sums[i])} de {money(ceiling)}<span className="block h-full bg-[#A3E635]" style={{ width: ${Math.min(sums[i] / ceiling * 100, 100)}% }} />;
})}Toque em uma categoria para ajustar seu teto.
{sectionTitle('O que você está guardando', <button aria-label="Criar meta" className={${control} grid w-11 shrink-0 place-items-center bg-[#5B21B6] text-white} onClick={() => setSheet({ type: 'goal' })}>)}
{goal ? <>

<button aria-label="Editar meta principal" onClick={() => setSheet({ type: 'editGoal', id: goal.id })} className={${control} grid h-10 w-10 place-items-center bg-[#F4F3F8] text-[#645E78] hover:text-[#5B21B6]}>
{goal.name}Seu próximo grande capítulo.
{money(goal.saved)}{percent(goal)}%
<div className="h-full bg-[#A3E635]" style={{ width: ${Math.min(percent(goal), 100)}% }} />
de {money(goal.target)} · {new Date(goal.date + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}
<button onClick={() => setSheet({ type: 'save', id: goal.id })} className={${control} mt-6 flex w-full items-center justify-center gap-2 bg-[#5B21B6] px-5 py-3 text-white}>Guardar um valor

{data.goals.slice(1).map(g => goalRow(g))}
</> : Nenhuma meta criada ainda. Clique no botão + acima para criar seu primeiro objetivo!}
}
{view === 'goals' && <button onClick={() => changeView('assistant')} className={${tileControl} group mt-8 flex w-full items-center justify-between gap-3 overflow-hidden border border-[#E5E3F0] bg-white p-4 text-left text-[#181424] md:p-6}>ASSISTENTE ESKGOMais clareza para a próxima conquista.Converse sobre seus registros e seus planos.}
{view === 'invoice' && <Invoice cards={data.cards} confirm={async items => {
if (!userId) return;
const rows = items.map(i => ({ user_id: userId, title: i.name, amount: i.amount, type: 'expense', category: i.category, card_name: i.card, date: i.date }));
const { error } = await supabase.from('transactions').insert(rows);
if (error) { setToast('Erro ao salvar itens da fatura.'); return; }
await loadUserData(userId);
setSelectedMonth(today().slice(0, 7));
setToast('Compras salvas no Supabase!');
}} />}
{view === 'assistant' && <Assistant data={{ ...data, expenses: monthExpenses }} />}
Seu assistente financeiro para grandes conquistas.Sincronizado com Supabase
{([['home', 'Home', 'home'], ['goals', 'Metas', 'goal'], ['assistant', 'Assistente', 'spark'], ['cards', 'Cartões', 'card'], ['profile', 'Perfil', 'user']] as const).map(([key, label, icon]) => {
const active = sheet?.type === 'account' ? key === 'profile' : key === view;
return <button key={key} aria-label={label} aria-current={active ? 'page' : undefined} onClick={() => key === 'profile' ? setSheet({ type: 'account' }) : changeView(key)} className={${control} grid h-[50px] w-[50px] shrink-0 place-items-center}>
<span className={grid shrink-0 place-items-center rounded-full ${key === 'assistant' ? 'h-[50px] w-[50px] bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white ring-2 ring-[#A3E635]' : h-[42px] w-[42px] ${active ? 'bg-[#5B21B6] text-white' : 'bg-[#F4F3F8] text-[#645E78]'}}}><Icon name={icon} className={key === 'assistant' ? '!h-6 !w-6' : ''} />
;
})}
{toast && {toast}}
{sheet && <SheetDialog close={() => setSheet(null)} title={sheet.type === 'expense' ? sheet.id ? 'Editar compra' : 'Adicionar gasto' : sheet.type === 'card' ? sheet.id ? 'Editar cartão' : 'Novo cartão' : sheet.type === 'goal' ? 'Nova meta' : sheet.type === 'editGoal' ? 'Editar meta' : sheet.type === 'save' ? 'Mais perto da conquista' : sheet.type === 'budget' ? sheet.category || 'Seu teto do mês' : sheet.type === 'logout' ? 'Deseja sair?' : 'Seu perfil'}>
{sheet.type === 'logout' ? <>
Sua sessão será encerrada com segurança. Seus dados continuam salvos na sua conta.
<button onClick={async () => { await supabase.auth.signOut(); setSheet(null); }} className={${control} w-full bg-[#5B21B6] p-3 text-white}>Sair da conta
</> : 
{sheet.type === 'account' && {data.name.slice(0, 1).toUpperCase()}{data.name}{data.email}}
{(sheet.type === 'expense' || sheet.type === 'goal' || sheet.type === 'editGoal' || sheet.type === 'card' || sheet.type === 'account') && <Field label={sheet.type === 'expense' ? 'Nome da compra' : sheet.type === 'card' ? 'Apelido do cartão' : sheet.type === 'account' ? 'Seu nome' : 'Nome da conquista'}><input autoComplete="off" className={input} name="name" required maxLength={48} defaultValue={sheet.type === 'expense' ? edited?.name : sheet.type === 'card' ? editedCard?.name : sheet.type === 'editGoal' ? editedGoal?.name : sheet.type === 'account' ? data.name : ''} placeholder={sheet.type === 'expense' ? 'Ex.: Mercado' : 'Digite um nome'} />}
{sheet.type !== 'account' && <Field label={sheet.type === 'card' ? 'Limite do cartão (R$)' : sheet.type === 'goal' || sheet.type === 'editGoal' ? 'Quanto quer guardar? (R$)' : sheet.type === 'budget' ? 'Teto mensal (R$)' : sheet.type === 'save' ? 'Quanto vai guardar? (R$)' : 'Valor da compra (R$)'}><input className={${input} text-2xl} name="amount" type="number" inputMode="decimal" min=".01" step=".01" required defaultValue={sheet.type === 'expense' ? edited?.amount : sheet.type === 'card' ? editedCard?.limit : sheet.type === 'editGoal' ? editedGoal?.target : sheet.type === 'budget' ? sheet.category ? data.categoryBudgets?.[sheet.category] || [1400, 920, 250, 400, 230][Number(sheet.id) || 0] : data.budget : sheet.type === 'save' ? 500 : undefined} placeholder="0,00" />}
{sheet.type === 'expense' && <>{categories.map(c => {c})}{['Pix / dinheiro', ...data.cards.map(c => c.name)].map(c => {c})}<input className={input} name="date" type="date" required defaultValue={edited?.date || today()} max={today()} /></>}
{sheet.type === 'card' && <><input className={input} name="base" type="number" min="0" step=".01" defaultValue={editedCard?.base || 0} required /><input className={input} name="due" type="number" min="1" max="31" required defaultValue={editedCard?.due || 8} /></>}
{(sheet.type === 'goal' || sheet.type === 'editGoal') && }
{sheet.type === 'save' && Para {data.goals.find(g => g.id === sheet.id)?.name}. O valor será somado ao seu progresso.}
{sheet.type === 'account' && <>
<button type="button" aria-pressed={data.hidden} onClick={toggleHidden} className={${control} flex items-center justify-between rounded-2xl bg-[#F4F3F8] px-4 text-sm}>Ocultar saldo{data.hidden ? 'Ativado' : 'Desativado'}
Conta conectada ao Supabase. Todos os seus dados estão protegidos por senha.
</>}
<button type="submit" className={${control} mt-1 flex items-center justify-center gap-2 bg-[#5B21B6] px-6 py-3 font-medium text-white}>{sheet.type === 'save' ? 'Guardar valor' : 'Salvar'}
{sheet.type === 'expense' && sheet.id && <button type="button" onClick={() => deleteExpense(sheet.id!)} className={${control} text-sm text-red-600 hover:bg-red-50}>Excluir compra}
{sheet.type === 'card' && sheet.id && <button type="button" onClick={() => deleteCard(sheet.id!)} className={${control} text-sm text-red-600 hover:bg-red-50}>Excluir cartão}
{sheet.type === 'editGoal' && sheet.id && <button type="button" onClick={() => deleteGoal(sheet.id!)} className={${control} text-sm text-red-600 hover:bg-red-50}>Excluir meta}
{sheet.type === 'account' && <button type="button" onClick={() => setSheet({ type: 'logout' })} className={${control} border border-[#E5E3F0] text-sm text-[#645E78]}>Sair da conta}
}
}
;
}
