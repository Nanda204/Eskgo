import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

type View = 'home' | 'cards' | 'goals' | 'invoice' | 'assistant';
type Expense = { id: number; name: string; amount: number; category: string; card: string; date: string };
type Card = { id: number; name: string; last: string; limit: number; base: number; due: number };
type Goal = { id: number; name: string; saved: number; target: number; date: string };
type Data = { expenses: Expense[]; cards: Card[]; goals: Goal[]; budget: number; categoryBudgets?: Record<string, number>; name: string; email: string; hidden: boolean };
type Sheet = { type: 'expense' | 'card' | 'goal' | 'save' | 'budget' | 'account' | 'logout'; id?: number; category?: string } | null;
const money = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const today = () => new Date().toISOString().slice(0, 10);
const monthLabel = (month: string) => new Date(`${month}-01T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const incomes = [{ date: today(), amount: 6000, name: 'Salário de referência' }];
const categories = ['Moradia', 'Alimentação', 'Transporte', 'Lazer', 'Assinaturas'];
const colors = ['#BF9DF5', '#F2BC70', '#78CFE0', '#F39DBA', '#C4DB8A'];
const seed: Data = {
  expenses: [
    { id: 1, name: 'Mercado Natural', amount: 286.5, category: 'Alimentação', card: 'Principal', date: today() },
    { id: 2, name: 'Netflix', amount: 39.9, category: 'Assinaturas', card: 'Principal', date: today() },
    { id: 3, name: 'Uber', amount: 24.6, category: 'Transporte', card: 'Principal', date: today() },
    { id: 4, name: 'Aluguel', amount: 1400, category: 'Moradia', card: 'Pix / dinheiro', date: today() },
    { id: 5, name: 'Restaurante Momo', amount: 279, category: 'Alimentação', card: 'Salário', date: today() },
    { id: 6, name: 'Cinema e café', amount: 310, category: 'Lazer', card: 'Viagem', date: today() },
  ],
  cards: [
    { id: 1, name: 'Principal', last: '4552', limit: 3000, base: 933, due: 8 },
    { id: 2, name: 'Salário', last: '6917', limit: 5000, base: 361, due: 12 },
    { id: 3, name: 'Viagem', last: '1180', limit: 4000, base: 0, due: 27 },
  ],
  goals: [
    { id: 1, name: 'Viagem ao Japão', saved: 13600, target: 20000, date: '2027-12-01' },
    { id: 2, name: 'Reserva de emergência', saved: 7200, target: 10000, date: '2027-06-01' },
    { id: 3, name: 'Meu próximo curso', saved: 2700, target: 3000, date: '2027-02-01' },
    { id: 4, name: 'Carro novo', saved: 9600, target: 40000, date: '2028-12-01' },
  ],
  budget: 3200, name: 'Fernanda', email: 'fernanda@email.com', hidden: false,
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
  if (step < 0) return <main role="status" aria-label="Bem-vindo ao Eskgo" className="grid min-h-dvh place-items-center bg-[#F4F3F8] p-8"><Logo className="h-auto w-64 max-w-full" /></main>;
  const slide = introSlides[step];
  return <main className="grid min-h-screen min-h-dvh place-items-center overflow-x-hidden bg-[#F4F3F8] font-sans md:p-6 lg:p-0">
    <section aria-roledescription="carrossel" aria-label="Conheça o Eskgo" className="relative isolate flex min-h-[min(874px,100dvh)] w-full max-w-[420px] flex-col overflow-hidden bg-[#F4F3F8] md:min-h-[min(874px,calc(100dvh-48px))] md:rounded-[28px] lg:min-h-screen lg:min-h-dvh lg:max-w-none lg:flex-row lg:rounded-none">
      <button onClick={finish} className={`${control} absolute right-5 top-4 z-20 px-3 text-sm font-semibold text-[#62596F] focus-visible:ring-[#5B21B6] lg:right-10 lg:top-8 lg:text-white lg:focus-visible:ring-white`}>PULAR</button>
      <div className="relative flex h-[52dvh] min-h-[330px] max-h-[455px] shrink-0 items-end justify-center lg:h-auto lg:min-h-screen lg:w-1/2 lg:max-h-none lg:items-center lg:bg-white lg:p-10">
        <Mascot key={slide.image} src={slide.image} alt={slide.alt} className="h-full max-h-[425px] w-full object-contain pt-12 lg:h-[min(78dvh,900px)] lg:max-h-none lg:max-w-[800px] lg:pt-0" />
      </div>
      <div className="relative flex min-h-[420px] flex-1 flex-col items-center justify-end px-6 pb-7 pt-[132px] text-center text-white lg:w-1/2 lg:justify-center lg:bg-[#5B21B6] lg:px-12 lg:py-28">
        <svg viewBox="0 0 100 1000" preserveAspectRatio="none" className="pointer-events-none absolute -left-[79px] top-0 hidden h-full w-20 lg:block" aria-hidden="true"><path d="M100 0C5 150 5 275 50 425S105 755 0 1000H100Z" fill="#5B21B6" /></svg>
        <svg viewBox="0 0 402 430" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 -z-10 h-full w-full lg:hidden" aria-hidden="true"><path d={slide.wave} fill="#5B21B6" /></svg>
        <h1 ref={heading} tabIndex={-1} className="mb-10 text-[27px] font-bold leading-tight tracking-tight outline-none lg:max-w-xl lg:text-5xl min-[2000px]:text-6xl">{slide.title}</h1>
        <p className="max-w-[340px] text-xl font-medium leading-6 text-[#E9D5FF] lg:max-w-lg lg:text-2xl lg:leading-relaxed">{slide.description}</p>
        <button onClick={() => step === 2 ? finish() : setStep(s => s + 1)} aria-label={step === 2 ? 'Concluir apresentação e ir ao login' : `Próximo slide, ${step + 2} de 3`} className={`${control} mt-12 grid h-16 w-16 shrink-0 place-items-center p-1 focus-visible:ring-white`} style={{ background: `conic-gradient(#A3E635 ${(step + 1) / 3 * 100}%, #A78BCE 0)` }}>
          <span className="grid h-full w-full place-items-center rounded-full bg-white text-[#5B21B6]"><Icon name="back" strokeWidth={2.5} className="!h-6 !w-6 rotate-180" /></span>
        </button>
        <span className="sr-only">Slide {step + 1} de 3</span>
      </div>
    </section>
  </main>;
}
function Access({ enter }: { enter: () => void }) {
  const [signup, setSignup] = useState(false);
  const accessInput = 'w-full min-h-12 rounded-2xl border border-[#E5E3F0] bg-[#FAF9FC] px-4 text-base text-[#1A1425] placeholder:text-[#6F657D] outline-none focus:ring-2 focus:ring-[#5B21B6]';
  return <main className="min-h-dvh overflow-x-hidden bg-[#F4F3F8] font-sans text-[#1A1425]">
    <header className="mx-auto flex max-w-[1440px] items-center px-6 py-6 md:px-12 md:py-8"><Logo className="h-10 w-32" /></header>
    <div className="mx-auto grid max-w-[1280px] items-center gap-4 px-6 pb-10 md:px-12 md:py-12 lg:grid-cols-2 lg:gap-24">
      <section className="hidden lg:block"><p className="mb-5 font-mono text-xs tracking-[.2em] text-[#5B21B6]">MENOS RUÍDO. MAIS CLAREZA.</p><h1 className="max-w-lg text-5xl font-medium leading-[1.08] tracking-[-.05em]">Seu dinheiro.<br />Seus planos.<br /><span className="text-[#5B21B6]">Seu próximo passo.</span></h1><p className="mt-5 max-w-sm text-base leading-relaxed text-[#62596F]">Seu assistente financeiro para grandes conquistas. Tudo começa com você no controle.</p><div className="relative mx-auto mt-3 max-w-[390px]"><div className="absolute bottom-[6%] left-[23%] h-5 w-[55%] rounded-[100%] bg-[#302044]/20 blur-xl" /><Mascot src="/assets/mascot-wave.png" alt="Mascote gato Eskgo acenando para você" className="relative w-full object-contain" /></div></section>
      <div className="min-w-0">
      <Mascot src="/assets/mascot-wave.png" alt="Mascote gato Eskgo acenando para você" className="relative z-10 mx-auto -mb-3 h-36 w-36 object-contain lg:hidden" />
      <section className="mx-auto w-full max-w-[500px] overflow-hidden rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-10">
        <div className="mb-8 flex rounded-full bg-[#F4F3F8] p-1" role="tablist" aria-label="Acesso">{['Entrar', 'Criar conta'].map((label, i) => <button key={label} role="tab" aria-selected={signup === Boolean(i)} onClick={() => setSignup(Boolean(i))} className={`${control} flex-1 px-4 text-sm focus-visible:ring-[#5B21B6] ${signup === Boolean(i) ? 'bg-[#5B21B6] text-white' : 'text-[#62596F]'}`}>{label}</button>)}</div>
        <p className="mb-3 font-mono text-xs tracking-widest text-[#5B21B6]">BEM-VINDO AO ESKGO</p><h2 className="mb-3 text-3xl tracking-tight">{signup ? 'Um novo começo.' : 'Bom ter você de volta.'}</h2><p className="mb-8 text-sm leading-relaxed text-[#62596F]">{signup ? 'Crie espaço para suas próximas conquistas.' : 'Seu dinheiro e seus planos, no mesmo lugar.'}</p>
        <form noValidate onSubmit={e => { e.preventDefault(); enter(); }} className="grid gap-5">
          {signup && <label className="grid gap-2 text-sm text-[#51475F]">Seu nome<input className={accessInput} placeholder="Como podemos te chamar?" autoComplete="name" /></label>}
          <label className="grid gap-2 text-sm text-[#51475F]">E-mail<input className={accessInput} type="email" placeholder="voce@email.com" autoComplete="email" /></label>
          <label className="grid gap-2 text-sm text-[#51475F]">Senha<input className={accessInput} type="password" placeholder="Sua senha" autoComplete={signup ? 'new-password' : 'current-password'} /></label>
          <button className={`${control} mt-2 flex items-center justify-center gap-3 bg-[#5B21B6] px-5 py-4 font-medium text-white hover:bg-[#4C1D95] focus-visible:ring-[#5B21B6]`} type="submit">{signup ? 'Criar conta e entrar' : 'Entrar'}<Icon name="arrow" /></button>
        </form>
      </section>
      </div>
    </div>
  </main>;
}
const demoPurchases = [
  { name: 'Mercado da semana', amount: 186.9, category: 'Alimentação' },
  { name: 'Spotify', amount: 21.9, category: 'Assinaturas' },
  { name: 'Uber · volta para casa', amount: 35.2, category: 'Transporte' },
  { name: 'Restaurante', amount: 76, category: 'Alimentação' },
];
function Invoice({ cards, confirm }: { cards: Card[]; confirm: (items: Expense[]) => void }) {
  const [stage, setStage] = useState<'choose' | 'reading' | 'review' | 'done'>('choose');
  const [filename, setFilename] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(demoPurchases.map((_, i) => i));
  const [cardName, setCardName] = useState(cards[0].name);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (stage !== 'reading') return;
    const timer = setInterval(() => setProgress(n => Math.min(n + 20, 100)), 250);
    const finish = setTimeout(() => setStage('review'), 1500);
    return () => { clearInterval(timer); clearTimeout(finish); };
  }, [stage]);
  function start(file?: File) {
    if (file && (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)) { setError('Escolha PDF, JPG, PNG ou WebP de até 10 MB.'); return; }
    setError(''); setFilename(file?.name || 'fatura-demonstracao.pdf'); setSelected(demoPurchases.map((_, i) => i)); setProgress(0); setStage('reading');
  }
  const total = selected.reduce((sum, i) => sum + demoPurchases[i].amount, 0);
  return <div className="mx-auto grid max-w-[1100px] gap-6 lg:grid-cols-[1fr_1.1fr]">
    <aside className="overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-7 text-[#181424] md:p-9"><span className="mb-12 inline-flex rounded-full border border-[#E5E3F0] px-3 py-1 font-mono text-xs text-[#5B21B6]">ESKGO PLUS</span><Icon name="file" className="!h-10 !w-10 text-[#5B21B6]" /><h2 className="mb-4 mt-6 text-4xl tracking-tighter">Da fatura<br />à clareza.</h2><p className="max-w-sm text-base leading-relaxed text-[#645E78]">Suas compras organizadas em um só lugar. Você revisa e decide o que entra.</p><div className="mt-10 space-y-4 border-t border-[#E5E3F0] pt-6">{['Escolha PDF ou foto', 'Revise as compras', 'Confirme os lançamentos'].map((s, i) => <p key={s} className="flex items-center gap-3 text-sm"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#A3E635] text-xs">0{i + 1}</span>{s}</p>)}</div></aside>
    <section className="min-w-0 overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-6 md:p-8">
      <p className="mb-6 rounded-2xl bg-[#F4F3F8] p-4 text-sm leading-relaxed text-[#5B21B6]">Demonstração de interface. O arquivo não é enviado nem lido. Os resultados abaixo são exemplos fixos, sem OpenAI.</p>
      {stage === 'choose' && <><h2 className="mb-2 text-2xl tracking-tight">Vamos organizar sua fatura?</h2><p className="mb-6 text-sm text-[#645E78]">Selecione um arquivo para testar o fluxo.</p><label className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-4 rounded-[24px] border border-dashed border-[#D8CCFA]/50 bg-[#D8CCFA]/5 p-6 text-center focus-within:ring-2 focus-within:ring-[#D8CCFA]"><Icon name="file" className="!h-8 !w-8 text-[#5B21B6]" /><span className="text-base">Escolher PDF ou foto</span><span className="text-sm text-[#645E78]">PDF, JPG, PNG ou WebP · até 10 MB</span><input aria-label="Selecionar fatura" className="w-full max-w-64 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-[#D8CCFA] file:p-3 file:text-[#181424]" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => { if (e.target.files?.[0]) start(e.target.files[0]); }} /></label><button onClick={() => start()} className={`${control} mt-6 w-full bg-[#5B21B6] text-white! px-5 py-3 text-[#181424]`}>Experimentar com fatura de exemplo</button></>}
      {error && <p role="alert" className="mt-4 text-sm text-[#9F2341]">{error}</p>}
      {stage === 'reading' && <div role="status" className="py-12 text-center"><span className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-[#D8CCFA]/10 text-[#5B21B6]"><Icon name="file" className="!h-8 !w-8 motion-safe:animate-pulse" /></span><h2 className="text-2xl">Lendo sua fatura</h2><p className="mt-3 break-all text-sm text-[#645E78]">{filename}</p><p className="mt-2 text-sm text-[#645E78]">Simulando a leitura para validação visual…</p><progress aria-label="Progresso da simulação" max="100" value={progress} className="mt-8 h-2 w-full accent-[#D8CCFA]" /><button onClick={() => setStage('choose')} className={`${control} mt-5 px-5 text-sm text-[#645E78]`}>Cancelar</button></div>}
      {stage === 'review' && <><div className="mb-6 flex items-center justify-between"><h2 className="text-2xl">Encontramos <span className="text-[#5B21B6]">{demoPurchases.length} compras</span></h2></div><p className="mb-5 text-sm text-[#645E78]">Dados demonstrativos · selecione o que deseja registrar.</p><Field label="Adicionar ao cartão"><select className={input} value={cardName} onChange={e => setCardName(e.target.value)}>{cards.map(c => <option key={c.id}>{c.name}</option>)}</select></Field><div className="my-5">{demoPurchases.map((p, i) => <label key={p.name} className="flex min-h-20 cursor-pointer items-center gap-3 border-b border-[#E5E3F0] py-3"><input type="checkbox" className="h-5 w-5 accent-[#D8CCFA]" checked={selected.includes(i)} onChange={() => setSelected(s => s.includes(i) ? s.filter(n => n !== i) : [...s, i])} /><span className="min-w-0 flex-1 text-sm">{p.name}<span className="mt-1 block text-xs text-[#645E78]">{p.category}</span></span><span className="text-sm">{money(p.amount)}</span></label>)}</div><div className="mb-6 flex items-center justify-between"><span className="text-sm text-[#645E78]">{selected.length} selecionadas</span><span className="text-2xl tracking-tight">{money(total)}</span></div><button disabled={!selected.length} onClick={() => { const now = Date.now(); confirm(selected.map((i, n) => ({ ...demoPurchases[i], id: now + n, date: today(), card: cardName }))); setStage('done'); }} className={`${control} w-full bg-[#5B21B6] text-white! px-5 py-3 text-[#181424] disabled:cursor-not-allowed disabled:bg-stone-600 disabled:text-[#181424]`}>Confirmar compras de exemplo</button><button onClick={() => setStage('choose')} className={`${control} mt-3 w-full text-sm text-[#645E78]`}>Escolher outra fatura</button></>}
      {stage === 'done' && <div role="status" className="py-12 text-center"><span className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-[#5B21B6] text-white! text-[#181424]"><Icon name="check" /></span><h2 className="text-2xl">Tudo no seu lugar.</h2><p className="my-5 text-sm leading-relaxed text-[#645E78]">{selected.length} compras demonstrativas adicionadas. Seu saldo e o mês já foram atualizados neste navegador.</p><button onClick={() => setStage('choose')} className={`${control} mt-4 w-full bg-[#D8CCFA] px-5 py-3 text-[#181424]`}>Testar outra fatura</button></div>}
    </section>
  </div>;
}
function ChatAvatar({ name }: { name?: string }) {
  return <span className={`relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border text-sm ${name ? 'border-[#5B21B6] bg-[#5B21B6] text-white' : 'border-[#DDD6FE] bg-[#EDE9FE]'}`} aria-label={name ? `Avatar de ${name}` : 'Avatar do Assistente Eskgo'}>
    {name ? name.slice(0, 1).toUpperCase() : <Mascot src="/assets/mascot-face.png" alt="Rosto do gato Eskgo" className="h-full w-full scale-100 object-cover object-[50%_10%]" />}
  </span>;
}
function Assistant({ data }: { data: Data }) {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string; time: string }[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, pending]);
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      const total = data.expenses.reduce((s, e) => s + e.amount, 0);
      const food = data.expenses.filter(e => e.category === 'Alimentação').reduce((s, e) => s + e.amount, 0);
      const subscriptions = data.expenses.filter(e => e.category === 'Assinaturas').reduce((s, e) => s + e.amount, 0);
      const goal = data.goals[0];
      const text = /viagem|meta|guardar/i.test(pending)
        ? `Você já guardou ${money(goal.saved)} para ${goal.name}. Faltam ${money(Math.max(goal.target - goal.saved, 0))}. Separando ${money(food * .2)} por mês (20% da alimentação registrada), você pode direcionar esse valor à conquista.`
        : /assinatura/i.test(pending) ? `Suas assinaturas registradas somam ${money(subscriptions)} no período. Revendo metade desse valor, você liberaria ${money(subscriptions / 2)} por mês. Não identificamos cobranças fora dos registros locais.`
        : /delivery|alimenta/i.test(pending) ? `Você registrou ${money(food)} em Alimentação. Ainda não distinguimos delivery de mercado nos dados locais. Reduzir 20% dessa categoria representaria ${money(food * .2)} para seus planos.`
        : `Seus gastos registrados somam ${money(total)}. O teto é ${money(data.budget)}: ${total <= data.budget ? `restam ${money(data.budget - total)}` : `você ultrapassou em ${money(total - data.budget)}`}. Cada nova compra atualiza esse panorama.`;
      setMessages(m => [...m, { role: 'assistant', text, time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }]); setPending('');
    }, 900);
    return () => clearTimeout(timer);
  }, [pending, data]);
  function send(text: string) { if (!text.trim() || pending) return; setMessages(m => [...m, { role: 'user', text: text.trim(), time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) }]); setPending(text.trim()); setDraft(''); }
  return <section className="mx-auto max-w-3xl overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-5 md:p-8">
    <div className="mb-6 flex items-center gap-4 border-b border-[#E5E3F0] pb-6"><Mascot src="/assets/mascot-assistant.png" alt="Gato Eskgo segurando uma lâmpada" className="h-24 w-24 shrink-0 object-contain" /><div className="min-w-0"><h2 className="font-mono text-xs tracking-widest">ASSISTENTE ESKGO</h2><p className="mt-2 text-sm leading-relaxed text-[#645E78]">Respostas locais com base nos seus registros.</p></div></div>
    <div role="log" aria-label="Conversa demonstrativa" aria-live="polite" className="max-h-[480px] min-h-64 space-y-5 overflow-y-auto pr-1">
      {!messages.length && <div className="overflow-hidden rounded-[24px] border border-[#E5E3F0] bg-[#F4F3F8] p-6 text-[#181424]"><Icon name="spark" className="text-[#5B21B6]" /><h3 className="mb-3 mt-6 text-2xl tracking-tight">Seu próximo passo começa com uma boa pergunta.</h3><p className="text-sm leading-relaxed text-[#645E78]">Vamos olhar seus registros? Pergunte sobre o mês, alimentação, assinaturas ou suas metas. As respostas são simuladas com os números salvos neste navegador.</p></div>}
      {messages.map((m, i) => <div key={i} className={`flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
        <ChatAvatar name={m.role === 'user' ? data.name : undefined} />
        <div className={`min-w-0 max-w-[calc(100%-50px)] overflow-hidden rounded-[22px] p-4 text-sm leading-relaxed [overflow-wrap:anywhere] md:p-5 ${m.role === 'user' ? 'bg-[#5B21B6] text-white' : 'border border-[#E5E3F0] bg-[#F4F3F8] text-[#181424]'}`}><p>{m.text}</p><span className="mt-3 block font-mono text-xs">{m.role === 'user' ? 'Você' : 'Assistente ESKGO'} · {m.time}</span></div>
      </div>)}
      {pending && <div role="status" className="flex items-center gap-3 py-4 text-sm text-[#5B21B6]"><ChatAvatar />Organizando seus números…</div>}<div ref={end} />
    </div>
    <div className="my-5 flex flex-wrap gap-2">{['Como está meu mês?', 'Quanto gastei com alimentação?', 'Como guardar mais para a viagem?'].map(q => <button key={q} disabled={Boolean(pending)} onClick={() => send(q)} className={`${control} border border-[#E5E3F0] px-4 py-2 text-sm text-[#645E78] disabled:cursor-wait`}>{q}</button>)}</div>
    <form onSubmit={e => { e.preventDefault(); send(draft); }} className="flex gap-2"><input aria-label="Pergunte sobre seu dinheiro" className={`${input} min-w-0 flex-1`} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Pergunte sobre seu dinheiro" maxLength={500} /><button aria-label="Enviar pergunta" disabled={Boolean(pending) || !draft.trim()} className={`${control} grid w-12 shrink-0 place-items-center bg-[#5B21B6] text-white! text-[#181424] disabled:bg-stone-600 disabled:text-[#181424]`}><Icon name="arrow" /></button></form>
  </section>;
}
export default function App() {
  const [data, setData] = useState<Data>(() => {
    try {
      const stored: Data | null = JSON.parse(localStorage.getItem('eskgo-v1') || 'null');
      return stored ? {
        ...stored,
        name: stored.name === 'Lucas' ? 'Fernanda' : stored.name,
        email: stored.email === 'lucas@email.com' ? 'fernanda@email.com' : stored.email,
      } : seed;
    } catch { return seed; }
  });
  const [view, setView] = useState<View>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState('');
  const [all, setAll] = useState(false);
  const [activeCard, setActiveCard] = useState(0);
  const [loggedOut, setLoggedOut] = useState(true);
  const [showIntro, setShowIntro] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(() => data.expenses.map(e => e.date.slice(0, 7)).sort().reverse()[0] || today().slice(0, 7));
  const [showCashflow, setShowCashflow] = useState(false);
  useEffect(() => { try { localStorage.setItem('eskgo-v1', JSON.stringify(data)); } catch { setToast('Não foi possível salvar neste navegador.'); } }, [data]);
  useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(''), 4000); return () => clearTimeout(timer); } }, [toast]);
  const monthExpenses = data.expenses.filter(e => e.date.startsWith(selectedMonth)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const total = monthExpenses.reduce((a, e) => a + e.amount, 0);
  const incomeTotal = incomes.filter(e => e.date.startsWith(selectedMonth)).reduce((sum, e) => sum + e.amount, 0);
  const months = [...new Set(['2026-10', '2026-11', ...data.expenses.map(e => e.date.slice(0, 7)), ...[0, 1, 2].map(i => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })])].sort().reverse();
  const previousDate = new Date(`${selectedMonth}-01T12:00:00`); previousDate.setMonth(previousDate.getMonth() - 1);
  const previousMonth = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`;
  const previousTotal = data.expenses.filter(e => e.date.startsWith(previousMonth)).reduce((sum, e) => sum + e.amount, 0);
  const difference = previousTotal ? Math.round((total / previousTotal - 1) * 100) : null;
  const savedExtra = data.goals.reduce((a, g) => a + g.saved, 0) - 33100;
  const balance = 10840 + incomes.reduce((sum, e) => sum + e.amount, 0) - data.expenses.reduce((sum, e) => sum + e.amount, 0) - savedExtra;
  const sums = categories.map(category => monthExpenses.filter(e => e.category === category).reduce((a, e) => a + e.amount, 0));
  const cardTotal = (c: Card) => c.base + data.expenses.filter(e => e.card === c.name).reduce((a, e) => a + e.amount, 0);
  const card = data.cards[activeCard] || data.cards[0];
  const goal = data.goals[0];
  const notify = (message: string) => { setSheet(null); setToast(message); };
  const changeView = (v: View) => { setView(v); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const percent = (g: Goal) => Math.round(g.saved / g.target * 100);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (key: string) => String(f.get(key) || '').trim();
    const amount = Number(text('amount').replace(',', '.'));
    if (sheet?.type === 'expense') {
      const item = { id: sheet.id || Date.now(), name: text('name'), amount, category: text('category'), card: text('card'), date: text('date') };
      setData(d => ({ ...d, expenses: sheet.id ? d.expenses.map(x => x.id === sheet.id ? item : x) : [item, ...d.expenses] }));
      setSelectedMonth(item.date.slice(0, 7));
    } else if (sheet?.type === 'card') {
      const previousName = data.cards.find(c => c.id === sheet.id)?.name;
      const item = { id: sheet.id || Date.now(), name: text('name'), last: text('last'), limit: amount, base: Number(text('base')), due: Number(text('due')) };
      if (data.cards.some(c => c.id !== sheet.id && c.name.toLowerCase() === item.name.toLowerCase())) { setToast('Escolha um apelido diferente para o cartão.'); return; }
      setData(d => ({ ...d, cards: sheet.id ? d.cards.map(x => x.id === sheet.id ? item : x) : [...d.cards, item], expenses: previousName ? d.expenses.map(x => x.card === previousName ? { ...x, card: item.name } : x) : d.expenses }));
    } else if (sheet?.type === 'goal') {
      setData(d => ({ ...d, goals: [...d.goals, { id: Date.now(), name: text('name'), target: amount, saved: 0, date: text('date') }] }));
    } else if (sheet?.type === 'save') {
      if (amount > balance) { setToast('O valor é maior que seu saldo disponível.'); return; }
      setData(d => ({ ...d, goals: d.goals.map(g => g.id === sheet.id ? { ...g, saved: g.saved + amount } : g) }));
    } else if (sheet?.type === 'budget') {
      const category = sheet.category;
      setData(d => category ? { ...d, categoryBudgets: { ...d.categoryBudgets, [category]: amount } } : { ...d, budget: amount });
    }
    else if (sheet?.type === 'account') setData(d => ({ ...d, name: text('name'), email: text('email') }));
    notify('Pronto! Alterações salvas neste navegador.');
  }
  const edited = data.expenses.find(e => e.id === sheet?.id);
  const editedCard = data.cards.find(c => c.id === sheet?.id);
  const sectionTitle = (title: string, action?: ReactNode) => <div className="mb-5 flex min-h-11 items-center justify-between gap-4"><h2 className="text-xl font-medium tracking-tight">{title}</h2>{action}</div>;
  const link = (label: string, action: () => void) => <button onClick={action} className={`${control} flex items-center gap-2 px-1 text-sm text-[#5B21B6]`}>{label}<Icon name="arrow" className="!h-4 !w-4" /></button>;
  const goalRow = (g: Goal) => <button key={g.id} onClick={() => setSheet({ type: 'save', id: g.id })} className={`${tileControl} flex w-full items-center gap-4 py-4 text-left`}>
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EDE9FE] text-[#5B21B6]"><Icon name={/reserva/i.test(g.name) ? 'shield' : /curso/i.test(g.name) ? 'graduation' : /carro/i.test(g.name) ? 'car' : 'goal'} /></span>
    <span className="min-w-0 flex-1"><span className="mb-2 flex justify-between gap-2 text-sm"><span className="truncate">{g.name}</span><span className="text-[#645E78]">{percent(g)}%</span></span><span className="block h-1 overflow-hidden rounded-full bg-[#E5E3F0]"><span className="block h-full rounded-full bg-[#A3E635]" style={{ width: `${Math.min(percent(g), 100)}%` }} /></span></span>
  </button>;
  if (showIntro) return <Introduction finish={() => { setShowIntro(false); window.scrollTo(0, 0); }} />;
  if (loggedOut) return <Access enter={() => { setLoggedOut(false); setView('home'); window.scrollTo(0, 0); }} />;
  return <div className="min-h-dvh overflow-x-hidden bg-[#F4F3F8] font-sans text-[#181424] selection:bg-[#D8CCFA] selection:text-[#181424]">
    <header className="border-b border-[#E5E3F0]">
      <div className="mx-auto flex h-24 max-w-[1440px] items-center justify-between px-5 md:px-10 lg:h-28 lg:px-14 min-[2000px]:max-w-[1800px]">
        <button aria-label="Eskgo, início" onClick={() => changeView('home')} className={`${control} grid place-items-center`}><Logo className="h-10 w-28" /></button>
        <nav aria-label="Navegação principal" className="hidden items-center gap-2 rounded-full border border-[#E5E3F0] bg-white p-1 md:flex">
          {([['home', 'Visão geral'], ['cards', 'Cartões'], ['goals', 'Metas']] as const).map(([v, label]) => <button key={v} aria-current={view === v ? 'page' : undefined} onClick={() => changeView(v)} className={`${control} px-6 text-sm ${view === v ? 'bg-[#5B21B6] text-white! text-[#181424]' : 'text-[#645E78] hover:bg-[#F4F3F8]'}`}>{label}</button>)}
        </nav>
        <button onClick={() => setSheet({ type: 'account' })} aria-label="Abrir conta" className={`${control} flex items-center gap-3 text-left`}>
          <span className="hidden text-sm md:block"><span className="block text-xs text-[#645E78]">Bom ter você aqui</span>Olá, {data.name}<span className="ml-2">✳</span></span>
          <span className="grid h-11 w-11 place-items-center rounded-full border border-[#D8CCFA]/30 bg-[#EEE5FC] text-sm text-[#5B21B6]">{data.name.slice(0, 1).toUpperCase()}</span>
        </button>
      </div>
    </header>
    <main className="mx-auto max-w-[1440px] px-5 pb-24 pt-7 md:px-10 md:pb-12 lg:px-14 lg:pt-10 min-[2000px]:max-w-[1800px] min-[2000px]:pt-16">
      <div className="mb-7 flex items-end justify-between gap-4 lg:mb-8">
        <div className="min-w-0"><div className="mb-2 font-mono text-xs tracking-[.2em] text-[#645E78]">{view === 'home' ? 'SEU DINHEIRO, COM CLAREZA' : view === 'invoice' || view === 'assistant' ? 'ESKGO PLUS' : 'CADA PASSO CONTA'}</div><h1 className="text-[29px] font-medium tracking-[-.045em] lg:text-4xl">{view === 'home' ? 'Tudo sob seu controle.' : view === 'cards' ? 'Sua carteira.' : view === 'invoice' ? 'Uma fatura, menos dúvidas.' : view === 'assistant' ? 'Vamos falar de dinheiro.' : 'Planos que saem do papel.'}</h1></div>
        {view === 'home' ? <span className="hidden items-center gap-2 pb-1 text-sm text-[#645E78] lg:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#5B21B6] text-white!" />Seu espaço financeiro pessoal</span> : <button onClick={() => changeView(view === 'assistant' ? 'goals' : 'home')} className={`${control} flex shrink-0 items-center gap-1 px-3 text-sm text-[#645E78]`}><Icon name="back" />{view === 'assistant' ? 'Metas' : 'Início'}</button>}
      </div>
      {view === 'home' && <>
        <div className="grid gap-5 lg:grid-cols-[1.14fr_1fr] lg:gap-6">
          <section className="relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-[linear-gradient(115deg,#BFA9FE_0%,#D8CCFA_40%,#BF9DF5_100%)] p-6 text-[#181424]">
            <div className="pointer-events-none absolute -bottom-52 -right-24 h-[440px] w-[440px] rounded-full border border-black/10" /><div className="pointer-events-none absolute -bottom-40 -right-12 h-[340px] w-[340px] rounded-full border border-black/10" />
            <div className="relative flex items-center justify-between gap-3"><Logo className="h-8 w-24" /><button onClick={() => changeView('assistant')} aria-label="Seu Assistente: abrir conversa sobre suas finanças" className={`${control} flex items-center gap-2 bg-[#5B21B6] px-4 text-sm font-medium text-white hover:bg-[#4C1D95]`}><Icon name="spark" />Seu Assistente</button></div>
            <div className="relative my-5" aria-live="polite"><div className="flex items-center gap-3 text-sm">{showCashflow ? 'Entradas vs. Saídas do mês' : 'Saldo atual'}<button aria-label={data.hidden ? 'Mostrar valores' : 'Ocultar valores'} aria-pressed={data.hidden} onClick={() => setData(d => ({ ...d, hidden: !d.hidden }))} className={`${control} grid w-11 place-items-center`}><Icon name="eye" /></button></div>
              {showCashflow ? <div className="grid grid-cols-2 gap-5 py-2"><div><p className="mb-2 text-sm">↙ Entradas</p><p className="text-2xl font-medium tracking-tight md:text-3xl">{data.hidden ? 'R$ •••' : money(incomeTotal)}</p></div><div><p className="mb-2 text-sm">↗ Saídas</p><p className="text-2xl font-medium tracking-tight md:text-3xl">{data.hidden ? 'R$ •••' : money(total)}</p></div></div> : <p className="text-[42px] font-medium leading-tight tracking-[-.055em] md:text-[54px] xl:text-[60px]">{data.hidden ? 'R$ •••••' : money(balance)}</p>}
            </div>
            <div className="relative flex items-center justify-between gap-3 text-sm"><span>{showCashflow ? monthLabel(selectedMonth) : 'Mais clareza. Mais possibilidades.'}</span><button aria-label={showCashflow ? 'Ver saldo atual' : 'Ver entradas e saídas do mês'} aria-pressed={showCashflow} onClick={() => setShowCashflow(v => !v)} className={`${control} grid h-11 w-11 shrink-0 place-items-center border border-[#5B21B6]/20 bg-white/30`}><Icon name="arrow" className={showCashflow ? 'rotate-180' : ''} /></button></div>
          </section>
          <section className="overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-6 md:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-xs tracking-[.16em] text-[#645E78]">ESTE MÊS</span><label className="relative min-w-0"><span className="sr-only">Selecionar mês dos registros</span><select value={selectedMonth} onChange={e => { setSelectedMonth(e.target.value); setAll(false); }} className={`${control} max-w-full appearance-none border border-[#E5E3F0] bg-[#F4F3F8] pl-3 pr-8 text-sm text-[#645E78]`}>{months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}</select><Icon name="down" className="pointer-events-none absolute right-2 top-3.5 !h-4 !w-4" /></label></div>
            <div className="flex flex-wrap items-end gap-x-4 gap-y-2"><p className="text-[38px] font-medium tracking-[-.05em]">{money(total)}</p>{difference !== null && <span className="mb-2 rounded-full bg-[#EEE5FC] px-2 py-1 text-xs text-[#5B21B6]">{difference <= 0 ? '↘' : '↗'} {Math.abs(difference)}% {difference <= 0 ? 'menos' : 'mais'}</span>}</div>
            <p className="mt-1 text-sm text-[#645E78]">em gastos registrados · {previousTotal ? 'vs. mês anterior' : 'sem registros no mês anterior'}</p>
            <div className="my-6 flex h-3.5 gap-1 overflow-hidden rounded-full" role="img" aria-label={`Gastos por categoria: ${categories.map((c, i) => `${c} ${money(sums[i])}`).join(', ')}`}>{sums.map((s, i) => <span key={i} style={{ width: `${total ? s / total * 100 : 0}%`, backgroundColor: colors[i] }} />)}</div>
            <div className="flex flex-wrap gap-x-5 gap-y-3">{categories.map((c, i) => <span key={c} className="flex items-center gap-2 text-sm text-[#645E78]"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[i] }} />{c}<span className="text-[#181424]">{total ? Math.round(sums[i] / total * 100) : 0}%</span></span>)}</div>
          </section>
        </div>
        <div className="my-6 grid grid-cols-4 gap-2 lg:my-7 lg:max-w-[800px] lg:gap-4">
          {[['plus', 'Adicionar', () => setSheet({ type: 'expense' })], ['file', 'Fatura', () => changeView('invoice')], ['card', 'Cartões', () => changeView('cards')], ['goal', 'Metas', () => changeView('goals')]].map(([icon, label, action], i) => <button key={String(label)} onClick={action as () => void} className={`${control} flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-[22px] px-2 text-sm md:flex-row md:gap-3 ${i === 0 ? 'bg-[#5B21B6] text-white! font-medium text-[#181424] hover:bg-[#4C1D95]' : 'border border-[#E5E3F0] bg-white hover:bg-[#F4F3F8]'}`}><Icon name={String(icon)} />{String(label)}</button>)}
        </div>
        <div className="grid items-start gap-8 lg:grid-cols-[1.14fr_1fr] lg:gap-6">
          <section className="min-w-0 overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-4 md:p-6">
            {sectionTitle('Últimas transações', link(all ? 'Ver menos' : 'Ver todas', () => setAll(!all)))}
            <div className="mb-2 font-mono text-xs tracking-widest text-[#645E78]">REGISTROS DO MÊS</div>
            {monthExpenses.length === 0 && <div className="py-10 text-sm leading-relaxed text-[#645E78]">Nenhuma compra em {monthLabel(selectedMonth)}. Selecione outro mês ou adicione um gasto.</div>}
            {(all ? monthExpenses : monthExpenses.slice(0, 4)).map(e => <button key={e.id} onClick={() => setSheet({ type: 'expense', id: e.id })} className={`${control} flex w-full items-center gap-4 rounded-none border-b border-[#E5E3F0] py-4 text-left hover:bg-[#F4F3F8]`}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#F4F3F8] text-[#5B21B6]"><Icon name={e.category === 'Alimentação' ? 'utensils' : e.category === 'Lazer' ? 'ticket' : e.category === 'Transporte' ? 'car' : e.category === 'Moradia' ? 'home' : e.category === 'Assinaturas' ? 'play' : 'bag'} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{e.name}</span><span className="mt-1 block text-xs text-[#645E78]">{e.category} · {e.card}</span></span><span className="shrink-0 text-right"><span className="block text-sm">− {money(e.amount)}</span><span className="mt-1 block text-xs text-[#645E78]">{new Date(e.date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span></span>
            </button>)}
          </section>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
            <section className="min-w-0 overflow-hidden rounded-[26px] border border-[#E5E3F0] bg-white p-5">
              {sectionTitle('Seus cartões', <button aria-label="Abrir cartões" onClick={() => changeView('cards')} className={`${control} grid w-11 place-items-center text-[#645E78]`}><Icon name="arrow" /></button>)}
              <button aria-label="Ver carteira" onClick={() => changeView('cards')} className={`${control} relative mb-5 block w-full pt-3 text-left`}><div className="absolute inset-x-4 top-0 h-24 rounded-[23px] bg-[#D8CCFA]" /><div className="absolute inset-x-2 top-1.5 h-24 rounded-[23px] bg-[#EEE5FC]" /><div className="relative"><WalletCard card={card} compact /></div></button>
              <div className="flex justify-between gap-2 text-xs text-[#645E78]"><span>Fatura atual</span><span className="text-sm text-[#181424]">{money(cardTotal(card))}</span></div>
            </section>
            <section className="min-w-0 overflow-hidden rounded-[26px] border border-[#E5E3F0] bg-white p-5">
              <div className="mb-5 flex min-h-11 items-center gap-2.5"><Icon name="goal" className="!h-[22px] !w-[22px] text-[#5B21B6]" /><h2 className="text-xl font-medium tracking-tight">Sua próxima conquista</h2></div>
              <div className="mb-5 mt-6 flex items-center justify-center"><div className="grid h-28 w-28 place-items-center rounded-full" style={{ background: `conic-gradient(#A3E635 ${Math.min(percent(goal), 100)}%, #E5E3F0 0)` }}><div className="grid h-[100px] w-[100px] place-items-center rounded-full bg-white text-2xl tracking-tight">{percent(goal)}%</div></div></div>
              <h3 className="text-center text-sm">{goal.name}</h3><p className="mt-1 text-center text-xs text-[#645E78]">{money(goal.saved)} guardados</p><div className="mt-4 flex justify-center">{link('Ver metas', () => changeView('goals'))}</div>
            </section>
          </div>
        </div>
      </>}
      {view === 'cards' && <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-16">
        <section className="min-w-0 overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-4 md:p-6"><div className="mb-7 flex flex-wrap gap-2">{data.cards.map((c, i) => <button aria-pressed={activeCard === i} onClick={() => setActiveCard(i)} key={c.id} className={`${control} px-5 text-sm ${activeCard === i ? 'bg-[#5B21B6] text-white' : 'bg-[#F4F3F8] text-[#645E78]'}`}>{c.name}</button>)}</div><button aria-label="Trocar cartão da frente" className={`${control} relative w-full pt-6 text-left`} onClick={() => setActiveCard((activeCard + 1) % data.cards.length)}><span className="absolute inset-x-6 top-0 h-40 rounded-[26px] bg-[#D8CCFA]" /><span className="absolute inset-x-3 top-3 h-40 rounded-[26px] bg-[#EEE5FC]" /><WalletCard card={card} /></button><p className="mt-4 text-center text-sm text-[#645E78]">Toque na pilha para trocar o cartão</p><div className="mt-5 flex justify-between">{link('Editar cartão', () => setSheet({ type: 'card', id: card.id }))}{link('Novo cartão', () => setSheet({ type: 'card' }))}</div></section>
        <section className="h-auto self-start overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-6"><p className="text-sm text-[#645E78]">Fatura atual · {card.name}</p><h2 className="my-4 text-5xl tracking-tighter">{money(cardTotal(card))}</h2><div className="my-6 h-2 overflow-hidden rounded-full bg-[#E5E3F0]"><div className="h-full rounded-full bg-[#A3E635]" style={{ width: `${Math.min(cardTotal(card) / card.limit * 100, 100)}%` }} /></div><div className="flex justify-between text-sm text-[#645E78]"><span>{Math.round(cardTotal(card) / card.limit * 100)}% do limite usado</span><span>{money(card.limit)}</span></div><p className="mt-5 text-sm text-[#5B21B6]">Vence em {card.due} dias</p><p className="mt-6 border-t border-[#E5E3F0] pt-5 text-sm leading-relaxed text-[#645E78]">Uma carteira para acompanhar, não para pagar. As faturas são calculadas com seus valores manuais e compras registradas.</p></section>
        <section className="min-w-0 overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-4 md:p-6 lg:col-span-2">{sectionTitle('Próximas faturas')}{data.cards.map(c => <div key={c.id} className="flex min-w-0 items-center gap-3 border-b border-[#E5E3F0] py-5 last:border-b-0">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${/sal[aá]rio/i.test(c.name) ? 'bg-[#5B21B6] text-white' : /viagem/i.test(c.name) ? 'bg-[#181424] text-[#A3E635]' : 'bg-[#EDE9FE] text-[#5B21B6]'}`}><Icon name="card" /></span>
          <span className="min-w-0 flex-1 truncate">{c.name}<span className="ml-3 text-sm text-[#645E78]">•• {c.last}</span></span><span className="shrink-0 text-right">{money(cardTotal(c))}<span className="mt-1 block text-xs text-[#645E78]">Em {c.due} dias</span></span>
        </div>)}</section>
      </div>}
      {view === 'goals' && <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <section className="min-w-0 overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-4 md:p-6">{sectionTitle('Seu mês', link('Ajustar teto', () => setSheet({ type: 'budget' })))}<p className="text-sm text-[#645E78]">Ainda pode gastar</p><p className="my-3 text-4xl tracking-tighter md:text-5xl">{money(Math.max(data.budget - total, 0))}</p><p className="text-sm text-[#645E78]">de {money(data.budget)} planejados{total > data.budget ? ` · ${money(total - data.budget)} acima do teto` : ''}</p><div className="my-7 h-2 overflow-hidden rounded-full bg-[#E5E3F0]"><div className="h-full bg-[#A3E635]" style={{ width: `${Math.min(total / data.budget * 100, 100)}%` }} /></div><div className="grid grid-cols-2 gap-3">{categories.map((c, i) => {
          const ceiling = data.categoryBudgets?.[c] || [1400, 920, 250, 400, 230][i];
          return <button key={c} onClick={() => setSheet({ type: 'budget', category: c, id: i })} className={`${tileControl} min-w-0 overflow-hidden border border-[#E5E3F0] bg-white p-4 text-left`}><span className="text-sm text-[#645E78]">{c}</span><p className="mt-3 text-xl">{Math.round(sums[i] / ceiling * 100)}%</p><p className="mt-1 text-xs text-[#645E78]">{money(sums[i])} de {money(ceiling)}</p><span className="mt-3 block h-1 overflow-hidden rounded-full bg-[#E5E3F0]"><span className="block h-full bg-[#A3E635]" style={{ width: `${Math.min(sums[i] / ceiling * 100, 100)}%` }} /></span></button>;
        })}</div><p className="mt-5 text-sm text-[#645E78]">Toque em uma categoria para ajustar seu teto.</p></section>
        <section className="min-w-0 overflow-hidden rounded-[30px] border border-[#E5E3F0] bg-white p-4 md:p-6">
          {sectionTitle('O que você está guardando', <button aria-label="Criar meta" className={`${control} grid w-11 shrink-0 place-items-center bg-[#5B21B6] text-white`} onClick={() => setSheet({ type: 'goal' })}><Icon name="plus" /></button>)}
          <div className="mb-4 min-w-0 overflow-hidden rounded-[24px] border border-[#E5E3F0] bg-white p-4 text-[#181424] md:p-6">
            <Icon name="spark" className="text-[#5B21B6]" /><h3 className="mb-2 mt-6 text-2xl tracking-tight">{goal.name}</h3><p className="text-sm text-[#645E78]">Seu próximo grande capítulo.</p>
            <div className="mb-3 mt-7 flex flex-wrap items-end justify-between gap-2"><span className="text-3xl tracking-tight">{money(goal.saved)}</span><span>{percent(goal)}%</span></div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#E5E3F0]"><div className="h-full bg-[#A3E635]" style={{ width: `${Math.min(percent(goal), 100)}%` }} /></div>
            <p className="mt-3 text-sm text-[#645E78]">de {money(goal.target)} · {new Date(goal.date + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })}</p>
            <button onClick={() => setSheet({ type: 'save', id: goal.id })} className={`${control} mt-6 flex w-full items-center justify-center gap-2 bg-[#5B21B6] px-5 py-3 text-white`}><Icon name="plus" />Guardar um valor</button>
          </div>
          {data.goals.slice(1).map(g => goalRow(g))}
        </section>
      </div>}
      {view === 'goals' && <button onClick={() => changeView('assistant')} className={`${tileControl} group mt-8 flex w-full items-center justify-between gap-3 overflow-hidden border border-[#E5E3F0] bg-white p-4 text-left text-[#181424] md:p-6`}><span className="flex min-w-0 items-center gap-2 md:gap-5"><Mascot src="/assets/mascot-assistant.png" alt="Gato Eskgo com uma lâmpada" className="h-28 w-24 shrink-0 object-contain md:h-36 md:w-36" /><span className="min-w-0"><span className="font-mono text-xs tracking-widest text-[#5B21B6]">ASSISTENTE ESKGO</span><span className="mt-2 block text-lg tracking-tight md:text-xl">Mais clareza para a próxima conquista.</span><span className="mt-2 block text-sm text-[#645E78]">Converse sobre seus registros e seus planos.</span></span></span><span className="grid h-10 w-10 shrink-0 place-items-center self-center rounded-full bg-[#F4F3F8] text-[#5B21B6] transition-colors group-hover:bg-[#5B21B6] group-hover:text-white group-focus-visible:bg-[#5B21B6] group-focus-visible:text-white"><Icon name="arrow" className="!h-[18px] !w-[18px]" /></span></button>}
      {view === 'invoice' && <Invoice cards={data.cards} confirm={items => { setData(d => ({ ...d, expenses: [...items, ...d.expenses] })); setSelectedMonth(today().slice(0, 7)); setToast('Compras de exemplo adicionadas neste navegador.'); }} />}
      {view === 'assistant' && <Assistant data={{ ...data, expenses: monthExpenses }} />}
      <footer className="mt-12 flex flex-col justify-between gap-3 border-t border-[#E5E3F0] pt-6 text-xs text-[#645E78] md:flex-row"><span>Seu assistente financeiro para grandes conquistas.</span><span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#5B21B6] text-white!" />Dados salvos neste navegador</span></footer>
    </main>
    <nav aria-label="Navegação mobile" className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#E5E3F0] bg-white p-[6px] shadow-[0_8px_32px_#18142418] md:hidden">
      {([['home', 'Home', 'home'], ['goals', 'Metas', 'goal'], ['assistant', 'Assistente', 'spark'], ['cards', 'Cartões', 'card'], ['profile', 'Perfil', 'user']] as const).map(([key, label, icon]) => {
        const active = sheet?.type === 'account' ? key === 'profile' : key === view;
        return <button key={key} aria-label={label} aria-current={active ? 'page' : undefined} onClick={() => key === 'profile' ? setSheet({ type: 'account' }) : changeView(key)} className={`${control} grid h-[50px] w-[50px] shrink-0 place-items-center`}>
          <span className={`grid shrink-0 place-items-center rounded-full ${key === 'assistant' ? 'h-[50px] w-[50px] bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white ring-2 ring-[#A3E635]' : `h-[42px] w-[42px] ${active ? 'bg-[#5B21B6] text-white' : 'bg-[#F4F3F8] text-[#645E78]'}`}`}><Icon name={icon} className={key === 'assistant' ? '!h-6 !w-6' : ''} /></span>
        </button>;
      })}
    </nav>
    {toast && <div role="status" className="fixed bottom-28 left-1/2 z-[80] flex w-[calc(100%-40px)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#BF9DF5]/25 bg-white p-4 text-sm shadow-xl md:bottom-6"><Icon name="check" className="text-[#5B21B6]" />{toast}</div>}
    {sheet && <SheetDialog close={() => setSheet(null)} title={sheet.type === 'expense' ? sheet.id ? 'Detalhe da compra' : 'Adicionar gasto' : sheet.type === 'card' ? sheet.id ? 'Editar cartão' : 'Novo cartão' : sheet.type === 'goal' ? 'Nova meta' : sheet.type === 'save' ? 'Mais perto da conquista' : sheet.type === 'budget' ? sheet.category || 'Seu teto do mês' : sheet.type === 'logout' ? 'Deseja sair?' : 'Seu perfil'}>
      {sheet.type === 'logout' ? <><p className="mb-6 text-sm leading-relaxed text-[#645E78]">Seus dados ficam salvos somente neste navegador. Você pode voltar quando quiser.</p><button onClick={() => { setSheet(null); setLoggedOut(true); }} className={`${control} w-full bg-[#5B21B6] text-white! p-3 text-[#181424]`}>Sair da experiência</button></> : <form onSubmit={submit} className="grid gap-5">
        {sheet.type === 'account' && <div className="flex min-w-0 items-center gap-4 border-b border-[#E5E3F0] pb-5"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#EDE9FE] text-xl text-[#5B21B6]">{data.name.slice(0, 1).toUpperCase()}</span><div className="min-w-0"><p className="truncate text-lg font-medium">{data.name}</p><p className="truncate text-sm text-[#645E78]">{data.email}</p></div></div>}
        {(sheet.type === 'expense' || sheet.type === 'goal' || sheet.type === 'card' || sheet.type === 'account') && <Field label={sheet.type === 'expense' ? 'Nome da compra' : sheet.type === 'card' ? 'Apelido do cartão' : sheet.type === 'account' ? 'Seu nome' : 'Nome da conquista'}><input autoComplete="off" className={input} name="name" required maxLength={48} defaultValue={sheet.type === 'expense' ? edited?.name : sheet.type === 'card' ? editedCard?.name : sheet.type === 'account' ? data.name : ''} placeholder={sheet.type === 'expense' ? 'Ex.: Mercado' : 'Digite um nome'} /></Field>}
        {sheet.type !== 'account' && <Field label={sheet.type === 'card' ? 'Limite do cartão (R$)' : sheet.type === 'goal' ? 'Quanto quer guardar? (R$)' : sheet.type === 'budget' ? 'Teto mensal (R$)' : sheet.type === 'save' ? 'Quanto vai guardar? (R$)' : 'Valor da compra (R$)'}><input className={`${input} text-2xl`} name="amount" type="number" inputMode="decimal" min=".01" step=".01" required defaultValue={sheet.type === 'expense' ? edited?.amount : sheet.type === 'card' ? editedCard?.limit : sheet.type === 'budget' ? sheet.category ? data.categoryBudgets?.[sheet.category] || [1400, 920, 250, 400, 230][sheet.id || 0] : data.budget : sheet.type === 'save' ? 500 : undefined} placeholder="0,00" /></Field>}
        {sheet.type === 'expense' && <><Field label="Categoria"><select className={input} name="category" defaultValue={edited?.category}>{categories.map(c => <option key={c}>{c}</option>)}</select></Field><Field label="Como pagou?"><select className={input} name="card" defaultValue={edited?.card}>{['Pix / dinheiro', ...data.cards.map(c => c.name)].map(c => <option key={c}>{c}</option>)}</select></Field><Field label="Data da compra"><input className={input} name="date" type="date" required defaultValue={edited?.date || today()} max={today()} /></Field></>}
        {sheet.type === 'card' && <><Field label="Últimos quatro dígitos"><input className={input} name="last" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required defaultValue={editedCard?.last} placeholder="0000" /></Field><Field label="Fatura anterior aos registros (R$)"><input className={input} name="base" type="number" min="0" step=".01" defaultValue={editedCard?.base || 0} required /></Field><Field label="Vence em quantos dias?"><input className={input} name="due" type="number" min="1" max="31" required defaultValue={editedCard?.due || 8} /></Field></>}
        {sheet.type === 'goal' && <Field label="Data da conquista"><input className={input} name="date" type="date" min={today()} required /></Field>}
        {sheet.type === 'save' && <p className="text-sm text-[#645E78]">Para {data.goals.find(g => g.id === sheet.id)?.name}. O valor será separado do seu saldo disponível.</p>}
        {sheet.type === 'account' && <><Field label="E-mail de identificação (sem login)"><input className={input} name="email" type="email" required defaultValue={data.email} /></Field><button type="button" aria-pressed={data.hidden} onClick={() => setData(d => ({ ...d, hidden: !d.hidden }))} className={`${control} flex items-center justify-between rounded-2xl bg-[#F4F3F8] px-4 text-sm`}>Ocultar saldo<span>{data.hidden ? 'Ativado' : 'Desativado'}</span></button><p className="text-sm text-[#645E78]">Modo local, sem conta bancária ou autenticação. Seus dados não são enviados a um servidor.</p></>}
        <button type="submit" className={`${control} mt-1 flex items-center justify-center gap-2 bg-[#5B21B6] text-white! px-6 py-3 font-medium text-[#181424]`}>{sheet.type === 'save' ? 'Guardar valor' : 'Salvar'}<Icon name="arrow" /></button>
        {sheet.type === 'expense' && sheet.id && <button type="button" onClick={() => { setData(d => ({ ...d, expenses: d.expenses.filter(x => x.id !== sheet.id) })); notify('Compra apagada. Seu saldo foi atualizado.'); }} className={`${control} text-sm text-[#645E78]`}>Apagar compra</button>}
        {sheet.type === 'account' && <button type="button" onClick={() => setSheet({ type: 'logout' })} className={`${control} border border-[#E5E3F0] text-sm text-[#645E78]`}>Sair da conta</button>}
      </form>}
    </SheetDialog>}
  </div>;
}
