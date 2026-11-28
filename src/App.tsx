import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { supabase } from './supabase';

// ============================================================================
// 1. TIPOS E INTERFACES
// ============================================================================

type View = 'home' | 'cards' | 'goals' | 'invoice' | 'assistant';

type Expense = {
  id: string;
  name: string;
  amount: number;
  category: string;
  card: string;
  date: string;
};

type Card = {
  id: string;
  name: string;
  last: string;
  limit: number;
  base: number;
  due: number;
};

type Goal = {
  id: string;
  name: string;
  saved: number;
  target: number;
  date: string;
};

type Data = {
  expenses: Expense[];
  cards: Card[];
  goals: Goal[];
  budget: number;
  categoryBudgets?: Record<string, number>;
  name: string;
  email: string;
  hidden: boolean;
};

type Sheet = {
  type: 'expense' | 'card' | 'goal' | 'editGoal' | 'save' | 'budget' | 'account' | 'logout';
  id?: string;
  category?: string;
} | null;

// ============================================================================
// 2. CONSTANTES E HELPERS
// ============================================================================

const money = (n: number) =>
  n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const today = () => new Date().toISOString().slice(0, 10);

const monthLabel = (month: string) =>
  new Date(`${month}-01T12:00:00`).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });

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

const demoPurchases = [
  { name: 'Mercado da semana', amount: 186.9, category: 'Alimentação' },
  { name: 'Spotify', amount: 21.9, category: 'Assinaturas' },
  { name: 'Uber · volta para casa', amount: 35.2, category: 'Transporte' },
  { name: 'Restaurante', amount: 76, category: 'Alimentação' },
];

const introSlides = [
  {
    title: 'Seu dinheiro, sem mistério.',
    description:
      'Registre seus gastos em segundos e tenha clareza total de para onde vai cada centavo.',
    image: '/assets/mascot-wave.png',
    alt: 'Mascote gato Eskgo acenando',
    wave: 'M0 0C110 80 260 45 402 105V430H0Z',
  },
  {
    title: 'Cartões sob controle.',
    description:
      'Acompanhe o limite usado e o valor da fatura sem sustos no fim do mês.',
    image: '/assets/mascot-card.png',
    alt: 'Mascote gato Eskgo segurando um cartão',
    wave: 'M0 105Q201 -5 402 115V430H0Z',
  },
  {
    title: 'Realize suas metas.',
    description:
      'Defina objetivos claros, acompanhe seu progresso e faça seu dinheiro render mais.',
    image: '/assets/mascot-goal.png',
    alt: 'Mascote gato Eskgo com um troféu de metas',
    wave: 'M0 115C145 65 275 105 402 0V430H0Z',
  },
];

// ============================================================================
// 3. TOKENS DE ESTILO (TAILWIND)
// ============================================================================

const control =
  'min-h-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] cursor-pointer';
const tileControl = control.replace('rounded-full', 'rounded-2xl');
const input =
  'w-full min-h-12 rounded-2xl border border-[#E5E3F0] bg-[#F4F3F8] px-4 text-base text-[#181424] outline-none focus:ring-2 focus:ring-[#5B21B6]';

// ============================================================================
// 4. ÍCONES E COMPONENTES DE UI REUTILIZÁVEIS
// ============================================================================

const paths: Record<string, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  back: <path d="m14 6-6 6 6 6" />,
  down: <path d="m7 9 5 5 5-5" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  card: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 10h18M7 15h3" />
    </>
  ),
  goal: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <path d="m12 12 8-8" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  home: (
    <>
      <path d="m3 10 9-7 9 7v10H3Z" />
      <path d="M9 20v-7h6v7" />
    </>
  ),
  bag: (
    <>
      <path d="M5 8h14l1 12H4L5 8Z" />
      <path d="M9 8V6a3 3 0 0 1 6 0v2" />
    </>
  ),
  utensils: (
    <>
      <path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M20 21V3c-4 3-5 8 0 9" />
    </>
  ),
  ticket: (
    <>
      <path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4Z" />
      <path d="M15 5v3m0 3v2m0 3v3" />
    </>
  ),
  car: (
    <>
      <path d="m5 9 2-5h10l2 5M3 10h18v8H3Z" />
      <path d="M6 18v2m12-2v2M6 14h2m8 0h2" />
    </>
  ),
  play: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="5" />
      <path d="m10 8 6 4-6 4Z" />
    </>
  ),
  spark: <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" />,
  check: <path d="m5 12 4 4L19 6" />,
  file: (
    <>
      <path d="M14 3H5v18h14V8Z" />
      <path d="M14 3v6h5M8 13h8m-8 4h5" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  graduation: (
    <>
      <path d="m2 9 10-5 10 5-10 5Z" />
      <path d="M6 11v6q6 5 12 0v-6M22 9v8" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),
  edit: <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
};

function Icon({
  name,
  className = '',
  strokeWidth = 1.6,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      className={`h-5 w-5 shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.bag}
    </svg>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-2 text-sm text-[#645E78]">
      <span>{label}</span>
      {children}
    </label>
  );
}

function SheetDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const el = ref.current!;
    const items = () =>
      Array.from(el.querySelectorAll<HTMLElement>('button,input,select')).filter(
        (x) => !x.hasAttribute('disabled')
      );

    items()[0]?.focus();

    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const list = items();
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    document.addEventListener('keydown', key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [close]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm md:items-center md:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[32px] border border-[#E5E3F0] bg-white p-6 md:max-w-md md:rounded-[32px] md:p-8"
      >
        <div className="mb-7 flex items-center justify-between gap-4">
          <h2 id="sheet-title" className="text-2xl font-medium tracking-tight">
            {title}
          </h2>
          <button
            aria-label="Fechar"
            onClick={close}
            className={`${control} grid w-11 place-items-center bg-[#F4F3F8]`}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Logo({ className = '', light = false }: { className?: string; light?: boolean }) {
  const [failed, setFailed] = useState(false);

  return failed ? (
    <svg role="img" aria-label="eskgo." viewBox="0 0 200 68" className={className}>
      <text
        x="2"
        y="49"
        fontFamily="sans-serif"
        fontSize="59"
        fontWeight="700"
        letterSpacing="-4"
        fill={light ? '#FFFFFF' : '#140E21'}
      >
        eskgo<tspan fill="#5B21B6">.</tspan>
      </text>
    </svg>
  ) : (
    <img
      src="/assets/eskgo-logo.png"
      alt="eskgo."
      onError={() => setFailed(true)}
      className={`${className} object-contain ${light ? 'brightness-0 invert' : ''}`}
    />
  );
}

function Mascot({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  return failed ? (
    <svg viewBox="0 0 200 240" role="img" aria-label={alt} className={className}>
      <path
        d="M45 100 40 25 78 52Q100 42 122 52L160 25 155 100Q166 143 140 155L150 220H50L60 155Q34 143 45 100Z"
        fill="#332747"
      />
      <ellipse cx="77" cy="99" rx="12" ry="17" fill="white" />
      <ellipse cx="123" cy="99" rx="12" ry="17" fill="white" />
      <circle cx="79" cy="102" r="6" />
      <circle cx="121" cy="102" r="6" />
      <path d="m94 125 6 6 6-6" stroke="#D8CCFA" fill="none" strokeWidth="4" />
      <path d="M60 159h80v54H60Z" fill="#5B21B6" />
      <text x="73" y="192" fill="white" fontSize="17">
        eskgo.
      </text>
    </svg>
  ) : (
    <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />
  );
}

function WalletCard({ card, compact = false }: { card: Card; compact?: boolean }) {
  const salary = /sal[aá]rio/i.test(card.name);
  const travel = /viagem/i.test(card.name);

  const appearance = travel
    ? 'border-[#181424] bg-[#181424] text-[#A3E635]'
    : salary
    ? 'border-[#7C3AED] bg-[linear-gradient(115deg,#5B21B6,#7C3AED)] text-white'
    : 'border-[#E5E3F0] bg-[linear-gradient(115deg,#D8CCFA_0%,#E8DAFA_50%,#BF9DF5_100%)] text-[#181424]';

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-[26px] border p-6 ${appearance} ${
        compact ? 'h-44' : 'h-56 md:h-64'
      }`}
    >
      <div className="relative z-10 flex items-center justify-between">
        <Logo light={salary || travel} className="h-8 w-24" />
        <span className="text-sm">{card.name}</span>
      </div>

      <div className="pointer-events-none absolute -right-8 top-10 h-52 w-52 rounded-full border border-current/15" />
      <div className="pointer-events-none absolute -right-1 top-16 h-40 w-40 rounded-full border border-current/15" />

      <div className="relative">
        <div className="mb-3 h-7 w-9 rounded-md border border-current/40 bg-white/10">
          <div className="mt-3 border-t border-current/40" />
        </div>
        <div className="flex items-end justify-between">
          <span className="font-mono text-base tracking-[.15em]">•••• {card.last}</span>
          <span className="text-xl font-bold italic">visa</span>
        </div>
      </div>
    </div>
  );
}

function ChatAvatar({ name }: { name?: string }) {
  return (
    <span
      className={`relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border text-sm ${
        name
          ? 'border-[#5B21B6] bg-[#5B21B6] text-white'
          : 'border-[#DDD6FE] bg-[#EDE9FE] text-[#5B21B6]'
      }`}
      aria-label={name ? `Avatar de ${name}` : 'Avatar do Assistente Eskgo'}
    >
      {name ? name.slice(0, 1).toUpperCase() : <Icon name="spark" />}
    </span>
  );
}

// ============================================================================
// 5. TELAS SECUNDÁRIAS (ONBOARDING, LOGIN, FATURA, ASSISTENTE)
// ============================================================================

function Introduction({ finish }: { finish: () => void }) {
  const [step, setStep] = useState(-1);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setStep(0), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (step >= 0) heading.current?.focus();
  }, [step]);

  if (step < 0) {
    return (
      <main
        role="status"
        aria-label="Bem-vindo ao Eskgo"
        className="grid min-h-dvh place-items-center bg-[#F4F3F8] p-8"
      >
        <Logo className="h-auto w-64 max-w-full" />
      </main>
    );
  }

  const slide = introSlides[step];

  return (
    <main className="relative flex min-h-dvh flex-col justify-between bg-[#F4F3F8] lg:grid lg:grid-cols-2">
      <button
        onClick={finish}
        className={`${control} absolute right-5 top-4 z-20 px-3 text-sm font-semibold text-[#62596F] focus-visible:ring-[#5B21B6] lg:right-10 lg:top-8 lg:text-white lg:focus-visible:ring-white`}
      >
        PULAR
      </button>

      <div className="flex flex-1 flex-col items-center justify-center p-8">
        <Mascot src={slide.image} alt={slide.alt} className="h-64 w-auto object-contain lg:h-80" />
      </div>

      <div className="relative flex flex-col justify-between rounded-t-[36px] bg-[#5B21B6] p-8 text-white lg:rounded-none lg:p-16">
        <div className="mt-6">
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none lg:text-4xl">
            {slide.title}
          </h1>
          <p className="mt-4 text-base text-white/80 lg:text-lg">{slide.description}</p>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-white/70">Slide {step + 1} de 3</span>

          <button
            onClick={() => (step === 2 ? finish() : setStep((s) => s + 1))}
            aria-label={
              step === 2
                ? 'Concluir apresentação e ir ao login'
                : `Próximo slide, ${step + 2} de 3`
            }
            className={`${control} mt-12 grid h-16 w-16 shrink-0 place-items-center p-1 focus-visible:ring-white`}
            style={{
              background: `conic-gradient(#A3E635 ${((step + 1) / 3) * 100}%, #A78BCE 0)`,
            }}
          >
            <span className="grid h-full w-full place-items-center rounded-full bg-[#5B21B6] text-white">
              <Icon name="arrow" />
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}

function Access() {
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const accessInput =
    'w-full min-h-12 rounded-2xl border border-[#E5E3F0] bg-[#FAF9FC] px-4 text-base text-[#1A1425] placeholder:text-[#6F657D] outline-none focus:ring-2 focus:ring-[#5B21B6]';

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
      setErrorMsg(
        err?.message === 'Invalid login credentials'
          ? 'E-mail ou senha incorretos.'
          : err?.message || 'Erro ao autenticar.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh bg-[#F4F3F8] lg:grid-cols-2">
      {/* Lado Esquerdo: Branding */}
      <section className="hidden flex-col justify-between bg-[#5B21B6] p-14 text-white lg:flex">
        <Logo light className="h-9 w-28" />
        <div className="max-w-md space-y-4">
          <span className="text-xs font-semibold tracking-[.2em] text-[#A3E635]">
            MENOS RUÍDO. MAIS CLAREZA.
          </span>
          <h1 className="text-5xl font-semibold leading-tight tracking-tight">
            Seu dinheiro.
            <br />
            Seus planos.
            <br />
            Seu próximo passo.
          </h1>
          <p className="text-base text-white/80">
            Seu assistente financeiro para grandes conquistas. Tudo começa com você no controle.
          </p>
        </div>
        <span className="text-xs text-white/60">© Eskgo Finanças</span>
      </section>

      {/* Lado Direito: Formulário */}
      <section className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-10">
          <div role="tablist" className="mb-8 flex rounded-full bg-[#F4F3F8] p-1">
            {['Entrar', 'Criar conta'].map((label, i) => (
              <button
                key={label}
                role="tab"
                type="button"
                aria-selected={signup === Boolean(i)}
                onClick={() => {
                  setSignup(Boolean(i));
                  setErrorMsg('');
                }}
                className={`${control} flex-1 px-4 text-sm font-medium focus-visible:ring-[#5B21B6] ${
                  signup === Boolean(i) ? 'bg-[#5B21B6] text-white' : 'text-[#62596F]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mb-6">
            <span className="text-xs font-semibold tracking-widest text-[#5B21B6]">
              BEM-VINDO AO ESKGO
            </span>
            <h2 className="mt-1 text-2xl font-semibold text-[#181424]">
              {signup ? 'Um novo começo.' : 'Bom ter você de volta.'}
            </h2>
            <p className="mt-1 text-sm text-[#645E78]">
              {signup
                ? 'Crie espaço para suas próximas conquistas.'
                : 'Seu dinheiro e seus planos, no mesmo lugar.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-2xl bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>
          )}

          <form onSubmit={handleAuth} className="grid gap-4">
            {signup && (
              <Field label="Seu nome">
                <input
                  className={accessInput}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Como podemos te chamar?"
                  autoComplete="name"
                />
              </Field>
            )}

            <Field label="E-mail">
              <input
                className={accessInput}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
                autoComplete="email"
              />
            </Field>

            <Field label="Senha">
              <input
                className={accessInput}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                autoComplete={signup ? 'new-password' : 'current-password'}
              />
            </Field>

            <button
              disabled={loading}
              className={`${control} mt-2 flex items-center justify-center gap-3 bg-[#5B21B6] px-5 py-4 font-medium text-white hover:bg-[#4C1D95] focus-visible:ring-[#5B21B6] disabled:opacity-60`}
              type="submit"
            >
              {loading ? 'Aguarde...' : signup ? 'Criar conta e entrar' : 'Entrar'}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

function Invoice({
  cards,
  confirm,
}: {
  cards: Card[];
  confirm: (items: Omit<Expense, 'id'>[]) => Promise<void>;
}) {
  const [stage, setStage] = useState<'choose' | 'reading' | 'review' | 'done'>('choose');
  const [filename, setFilename] = useState('');
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(demoPurchases.map((_, i) => i));
  const [cardName, setCardName] = useState(cards[0]?.name || 'Pix / dinheiro');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (stage !== 'reading') return;
    const timer = setInterval(() => setProgress((n) => Math.min(n + 20, 100)), 250);
    const finish = setTimeout(() => setStage('review'), 1500);
    return () => {
      clearInterval(timer);
      clearTimeout(finish);
    };
  }, [stage]);

  function start(file?: File) {
    if (
      file &&
      (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 10 * 1024 * 1024)
    ) {
      setError('Escolha PDF, JPG, PNG ou WebP de até 10 MB.');
      return;
    }
    setError('');
    setFilename(file?.name || 'fatura-demonstracao.pdf');
    setSelected(demoPurchases.map((_, i) => i));
    setProgress(0);
    setStage('reading');
  }

  const total = selected.reduce((sum, i) => sum + demoPurchases[i].amount, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-[#E5E3F0] bg-white p-6 md:p-8">
        <span className="text-xs font-semibold tracking-widest text-[#5B21B6]">ESKGO PLUS</span>
        <h2 className="mt-1 text-2xl font-semibold">Da fatura à clareza.</h2>
        <p className="mt-1 text-sm text-[#645E78]">
          Suas compras organizadas em um só lugar. Você revisa e decide o que entra.
        </p>

        {/* Indicador de passos */}
        <div className="mt-6 grid grid-cols-3 gap-2">
          {['Escolha PDF ou foto', 'Revise as compras', 'Confirme os lançamentos'].map((s, i) => (
            <div key={s} className="rounded-2xl bg-[#F4F3F8] p-3 text-xs">
              <span className="block font-bold text-[#5B21B6]">0{i + 1}</span>
              <span className="text-[#645E78]">{s}</span>
            </div>
          ))}
        </div>

        <p className="mt-4 rounded-2xl bg-[#EDE9FE]/50 p-3 text-xs text-[#5B21B6]">
          Demonstração de leitura inteligente. Os itens selecionados serão salvos de verdade na sua
          conta.
        </p>
      </div>

      <div className="rounded-[28px] border border-[#E5E3F0] bg-white p-6 md:p-8">
        {stage === 'choose' && (
          <div className="flex flex-col items-center text-center">
            <h3 className="text-lg font-medium">Vamos organizar sua fatura?</h3>
            <p className="mb-6 mt-1 text-sm text-[#645E78]">
              Selecione um arquivo para testar o fluxo.
            </p>

            <label className="flex w-full cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-[#E5E3F0] bg-[#FAF9FC] p-6 hover:border-[#5B21B6]">
              <Icon name="file" className="mb-2 text-[#5B21B6]" />
              <span className="text-sm font-medium text-[#181424]">Escolher PDF ou foto</span>
              <span className="mb-4 mt-1 text-xs text-[#645E78]">
                PDF, JPG, PNG ou WebP · até 10 MB
              </span>
              <input
                aria-label="Selecionar fatura"
                className="w-full max-w-64 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-[#D8CCFA] file:p-3 file:text-[#181424]"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => {
                  if (e.target.files?.[0]) start(e.target.files[0]);
                }}
              />
            </label>

            <button
              onClick={() => start()}
              className={`${control} mt-6 w-full bg-[#5B21B6] px-5 py-3 text-white`}
            >
              Experimentar com fatura de exemplo
            </button>
          </div>
        )}

        {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}

        {stage === 'reading' && (
          <div className="flex flex-col items-center py-6 text-center">
            <h3 className="text-lg font-medium">Lendo sua fatura</h3>
            <p className="mt-1 text-sm text-[#645E78]">{filename}</p>
            <div className="my-5 h-2.5 w-full overflow-hidden rounded-full bg-[#F4F3F8]">
              <div
                className="h-full bg-[#5B21B6] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-[#645E78]">Extraindo compras da fatura…</p>
            <button
              onClick={() => setStage('choose')}
              className={`${control} mt-5 px-5 text-sm text-[#645E78]`}
            >
              Cancelar
            </button>
          </div>
        )}

        {stage === 'review' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-medium">
                Encontramos {demoPurchases.length} compras
              </h3>
              <p className="text-sm text-[#645E78]">
                Selecione o que deseja salvar no banco de dados.
              </p>
            </div>

            <Field label="Vincular ao cartão ou forma de pagamento">
              <select
                className={input}
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
              >
                {['Pix / dinheiro', ...cards.map((c) => c.name)].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>

            <div className="divide-y divide-[#E5E3F0]">
              {demoPurchases.map((p, i) => (
                <label
                  key={i}
                  className="flex cursor-pointer items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-[#5B21B6]"
                      checked={selected.includes(i)}
                      onChange={() =>
                        setSelected((s) =>
                          s.includes(i) ? s.filter((n) => n !== i) : [...s, i]
                        )
                      }
                    />
                    <div>
                      <span className="block text-sm font-medium">{p.name}</span>
                      <span className="text-xs text-[#645E78]">{p.category}</span>
                    </div>
                  </div>
                  <span className="text-sm font-semibold">{money(p.amount)}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-[#F4F3F8] p-4">
              <span className="text-sm text-[#645E78]">{selected.length} selecionadas</span>
              <span className="text-lg font-semibold">{money(total)}</span>
            </div>

            <button
              disabled={!selected.length}
              onClick={async () => {
                await confirm(
                  selected.map((i) => ({ ...demoPurchases[i], date: today(), card: cardName }))
                );
                setStage('done');
              }}
              className={`${control} w-full bg-[#5B21B6] px-5 py-3 text-white disabled:cursor-not-allowed disabled:bg-stone-400`}
            >
              Confirmar e salvar compras
            </button>

            <button
              onClick={() => setStage('choose')}
              className={`${control} mt-3 w-full text-sm text-[#645E78]`}
            >
              Escolher outra fatura
            </button>
          </div>
        )}

        {stage === 'done' && (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-[#A3E635] text-[#181424]">
              <Icon name="check" />
            </div>
            <h3 className="text-lg font-medium">Tudo no seu lugar.</h3>
            <p className="mt-1 text-sm text-[#645E78]">
              {selected.length} compras salvas na sua conta no Supabase.
            </p>
            <button
              onClick={() => setStage('choose')}
              className={`${control} mt-4 w-full bg-[#D8CCFA] px-5 py-3 text-[#181424]`}
            >
              Testar outra fatura
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Assistant({ data }: { data: Data }) {
  const [messages, setMessages] = useState<
    { role: 'user' | 'assistant'; text: string; time: string }[]
  >([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, pending]);

  useEffect(() => {
    if (!pending) return;

    const timer = setTimeout(() => {
      const total = data.expenses.reduce((s, e) => s + e.amount, 0);
      const food = data.expenses
        .filter((e) => e.category === 'Alimentação')
        .reduce((s, e) => s + e.amount, 0);
      const subscriptions = data.expenses
        .filter((e) => e.category === 'Assinaturas')
        .reduce((s, e) => s + e.amount, 0);
      const goal = data.goals[0];

      const text =
        /viagem|meta|guardar/i.test(pending) && goal
          ? `Você já guardou ${money(goal.saved)} para ${goal.name}. Faltam ${money(
              Math.max(goal.target - goal.saved, 0)
            )}. Separando ${money(food * 0.2 || 150)} por mês, você acelera essa conquista.`
          : /assinatura/i.test(pending)
          ? `Suas assinaturas registradas somam ${money(
              subscriptions
            )} no período. Revendo metade desse valor, você liberaria ${money(
              subscriptions / 2
            )} por mês.`
          : /delivery|alimenta/i.test(pending)
          ? `Você registrou ${money(
              food
            )} em Alimentação. Reduzir 20% dessa categoria representaria ${money(
              food * 0.2
            )} extras para seus planos.`
          : `Seus gastos registrados somam ${money(total)}. O teto é ${money(data.budget)}: ${
              total <= data.budget
                ? `restam ${money(data.budget - total)}`
                : `você ultrapassou em ${money(total - data.budget)}`
            }.`;

      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          text,
          time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setPending('');
    }, 900);

    return () => clearTimeout(timer);
  }, [pending, data]);

  function send(text: string) {
    if (!text.trim() || pending) return;
    setMessages((m) => [
      ...m,
      {
        role: 'user',
        text: text.trim(),
        time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setPending(text.trim());
    setDraft('');
  }

  return (
    <div className="flex flex-col rounded-[28px] border border-[#E5E3F0] bg-white p-6 md:p-8">
      <div className="mb-6 border-b border-[#E5E3F0] pb-4">
        <span className="text-xs font-semibold tracking-widest text-[#5B21B6]">
          ASSISTENTE ESKGO
        </span>
        <p className="mt-1 text-sm text-[#645E78]">
          Análise inteligente com base nos seus registros reais.
        </p>
      </div>

      <div className="mb-6 flex min-h-[260px] flex-col gap-4">
        {!messages.length && (
          <div className="my-auto rounded-2xl bg-[#F4F3F8] p-5 text-center">
            <h3 className="font-medium text-[#181424]">
              Seu próximo passo começa com uma boa pergunta.
            </h3>
            <p className="mt-1 text-sm text-[#645E78]">
              Pergunte sobre o mês, alimentação, assinaturas ou suas metas cadastradas.
            </p>
          </div>
        )}

        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex items-start gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <ChatAvatar name={m.role === 'user' ? data.name : undefined} />
            <div
              className={`min-w-0 max-w-[calc(100%-50px)] overflow-hidden rounded-[22px] p-4 text-sm leading-relaxed [overflow-wrap:anywhere] md:p-5 ${
                m.role === 'user'
                  ? 'bg-[#5B21B6] text-white'
                  : 'border border-[#E5E3F0] bg-[#F4F3F8] text-[#181424]'
              }`}
            >
              <p>{m.text}</p>
              <span className="mt-2 block text-[11px] opacity-70">
                {m.role === 'user' ? 'Você' : 'Assistente ESKGO'} · {m.time}
              </span>
            </div>
          </div>
        ))}

        {pending && (
          <p className="text-xs italic text-[#645E78]">Organizando seus números…</p>
        )}
        <div ref={end} />
      </div>

      {/* Sugestões rápidas */}
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          'Como está meu mês?',
          'Quanto gastei com alimentação?',
          'Como guardar mais para a viagem?',
        ].map((q) => (
          <button
            key={q}
            disabled={Boolean(pending)}
            onClick={() => send(q)}
            className={`${control} border border-[#E5E3F0] px-4 py-2 text-sm text-[#645E78] hover:bg-[#F4F3F8] disabled:cursor-wait`}
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="flex gap-2"
      >
        <input
          aria-label="Pergunte sobre seu dinheiro"
          className={`${input} min-w-0 flex-1`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Pergunte sobre seu dinheiro"
          maxLength={500}
        />
        <button
          aria-label="Enviar pergunta"
          disabled={Boolean(pending) || !draft.trim()}
          className={`${control} grid w-12 shrink-0 place-items-center bg-[#5B21B6] text-white disabled:bg-stone-400`}
        >
          <Icon name="arrow" />
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// 6. APLICAÇÃO PRINCIPAL (APP)
// ============================================================================

export default function App() {
  // --- Estados de Autenticação e Dados ---
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [data, setData] = useState<Data>(emptyData);

  // --- Estados de Navegação e Interface ---
  const [view, setView] = useState<View>('home');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState('');
  const [all, setAll] = useState(false);
  const [activeCard, setActiveCard] = useState(0);
  const [showIntro, setShowIntro] = useState(() => !localStorage.getItem('eskgo-intro-seen'));
  const [selectedMonth, setSelectedMonth] = useState(() => today().slice(0, 7));
  const [showCashflow, setShowCashflow] = useState(false);

  // --- 6.1. Monitora Sessão do Usuário no Supabase ---
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id ?? null);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // --- 6.2. Carrega Dados Reais do Usuário Autenticado (READ) ---
  async function loadUserData(uid: string) {
    setLoadingData(true);
    try {
      const [{ data: userResp }, txRes, cardsRes, goalsRes, settingsRes] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from('transactions')
          .select('*')
          .order('date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('cards').select('*').order('created_at', { ascending: true }),
        supabase.from('goals').select('*').order('created_at', { ascending: true }),
        supabase.from('user_settings').select('*').eq('user_id', uid).maybeSingle(),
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

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // --- 6.3. Cálculos Derivados (Mês, Saldo, Categorias, Cartões e Metas) ---
  const monthExpenses = data.expenses
    .filter((e) => e.date.startsWith(selectedMonth))
    .sort((a, b) => b.date.localeCompare(a.date));

  const total = monthExpenses.reduce((a, e) => a + e.amount, 0);
  const incomeTotal = incomes
    .filter((e) => e.date.startsWith(selectedMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  const months = [
    ...new Set([
      today().slice(0, 7),
      ...data.expenses.map((e) => e.date.slice(0, 7)),
      ...[0, 1, 2].map((i) => {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      }),
    ]),
  ]
    .sort()
    .reverse();

  const previousDate = new Date(`${selectedMonth}-01T12:00:00`);
  previousDate.setMonth(previousDate.getMonth() - 1);
  const previousMonth = `${previousDate.getFullYear()}-${String(
    previousDate.getMonth() + 1
  ).padStart(2, '0')}`;

  const previousTotal = data.expenses
    .filter((e) => e.date.startsWith(previousMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  const difference = previousTotal ? Math.round((total / previousTotal - 1) * 100) : null;

  const totalSaved = data.goals.reduce((a, g) => a + g.saved, 0);
  const balance = 6000 - data.expenses.reduce((sum, e) => sum + e.amount, 0) - totalSaved;

  const sums = categories.map((category) =>
    monthExpenses.filter((e) => e.category === category).reduce((a, e) => a + e.amount, 0)
  );

  const cardTotal = (c: Card) =>
    c.base + data.expenses.filter((e) => e.card === c.name).reduce((a, e) => a + e.amount, 0);

  const card = data.cards[activeCard] || data.cards[0];
  const goal = data.goals[0];

  const notify = (message: string) => {
    setSheet(null);
    setToast(message);
  };

  const changeView = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const percent = (g: Goal) => (g.target ? Math.round((g.saved / g.target) * 100) : 0);

  // --- 6.4. Operações CREATE e UPDATE no Supabase ---
  async function submit(e: FormEvent<HTMLFormElement>) {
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
        if (
          data.cards.some((c) => c.id !== sheet.id && c.name.toLowerCase() === name.toLowerCase())
        ) {
          setToast('Escolha um apelido diferente para o cartão.');
          return;
        }

        const previousName = data.cards.find((c) => c.id === sheet.id)?.name;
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
            await supabase
              .from('transactions')
              .update({ card_name: name })
              .eq('user_id', userId)
              .eq('card_name', previousName);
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
        const { error } = await supabase
          .from('goals')
          .update({
            title: text('name'),
            target_amount: amount,
            target_date: text('date'),
          })
          .eq('id', sheet.id);
        if (error) throw error;
      } else if (sheet?.type === 'save' && sheet.id) {
        const currentGoal = data.goals.find((g) => g.id === sheet.id);
        if (!currentGoal) return;
        const { error } = await supabase
          .from('goals')
          .update({ current_amount: currentGoal.saved + amount })
          .eq('id', sheet.id);
        if (error) throw error;
      } else if (sheet?.type === 'budget') {
        const category = sheet.category;
        const nextBudget = category ? data.budget : amount;
        const nextCatBudgets = category
          ? { ...data.categoryBudgets, [category]: amount }
          : data.categoryBudgets || {};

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

  // --- 6.5. Operações DELETE no Supabase ---
  async function deleteExpense(id: string) {
    if (!userId) return;
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    if (error) {
      setToast('Erro ao apagar compra.');
      return;
    }
    await loadUserData(userId);
    notify('Compra apagada com sucesso.');
  }

  async function deleteCard(id: string) {
    if (!userId) return;
    const { error } = await supabase.from('cards').delete().eq('id', id);
    if (error) {
      setToast('Erro ao apagar cartão.');
      return;
    }
    setActiveCard(0);
    await loadUserData(userId);
    notify('Cartão removido.');
  }

  async function deleteGoal(id: string) {
    if (!userId) return;
    const { error } = await supabase.from('goals').delete().eq('id', id);
    if (error) {
      setToast('Erro ao apagar meta.');
      return;
    }
    await loadUserData(userId);
    notify('Meta removida.');
  }

  async function toggleHidden() {
    if (!userId) return;
    const nextHidden = !data.hidden;
    setData((d) => ({ ...d, hidden: nextHidden }));
    await supabase.from('user_settings').upsert({
      user_id: userId,
      budget: data.budget,
      category_budgets: data.categoryBudgets || {},
      hidden: nextHidden,
    });
  }

  // --- 6.6. Helpers de Renderização ---
  const edited = data.expenses.find((e) => e.id === sheet?.id);
  const editedCard = data.cards.find((c) => c.id === sheet?.id);
  const editedGoal = data.goals.find((g) => g.id === sheet?.id);

  const sectionTitle = (title: string, action?: ReactNode) => (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-lg font-semibold text-[#181424]">{title}</h2>
      {action}
    </div>
  );

  const link = (label: string, action: () => void) => (
    <button
      onClick={action}
      className={`${control} flex items-center gap-2 px-1 text-sm font-medium text-[#5B21B6]`}
    >
      <span>{label}</span>
      <Icon name="arrow" className="h-4 w-4" />
    </button>
  );

  const goalRow = (g: Goal) => (
    <div key={g.id} className="flex items-center justify-between gap-3 py-2">
      <button
        onClick={() => setSheet({ type: 'save', id: g.id })}
        className={`${tileControl} flex min-w-0 flex-1 items-center gap-4 py-2 text-left`}
      >
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#EDE9FE] text-[#5B21B6]">
          <Icon
            name={
              /reserva/i.test(g.name)
                ? 'shield'
                : /curso/i.test(g.name)
                ? 'graduation'
                : /carro/i.test(g.name)
                ? 'car'
                : 'goal'
            }
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-sm">
            <span className="truncate font-medium text-[#181424]">{g.name}</span>
            <span className="font-semibold text-[#5B21B6]">{percent(g)}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F4F3F8]">
            <span
              className="block h-full rounded-full bg-[#A3E635]"
              style={{ width: `${Math.min(percent(g), 100)}%` }}
            />
          </div>
        </div>
      </button>

      <button
        aria-label={`Editar meta ${g.name}`}
        onClick={() => setSheet({ type: 'editGoal', id: g.id })}
        className={`${control} grid h-10 w-10 shrink-0 place-items-center bg-[#F4F3F8] text-[#645E78] hover:text-[#5B21B6]`}
      >
        <Icon name="edit" className="h-4 w-4" />
      </button>
    </div>
  );

  // --- 6.7. Guardas de Estado Inicial ---
  if (!authReady) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#F4F3F8]">
        <Logo className="h-10 w-32 animate-pulse" />
      </main>
    );
  }

  if (showIntro) {
    return (
      <Introduction
        finish={() => {
          localStorage.setItem('eskgo-intro-seen', '1');
          setShowIntro(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  if (!userId) {
    return <Access />;
  }

  // --- 6.8. Layout Principal ---
  return (
    <div className="min-h-dvh bg-[#F4F3F8] pb-28 text-[#181424] md:pb-12">
      {/* Cabeçalho Superior */}
      <header className="sticky top-0 z-30 border-b border-[#E5E3F0] bg-white/90 px-5 py-4 backdrop-blur-md md:px-10">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <button
            aria-label="Eskgo, início"
            onClick={() => changeView('home')}
            className={`${control} grid place-items-center`}
          >
            <Logo className="h-8 w-24" />
          </button>

          {/* Navegação Desktop */}
          <nav aria-label="Principal" className="hidden items-center gap-2 md:flex">
            {(
              [
                ['home', 'Visão geral'],
                ['cards', 'Cartões'],
                ['goals', 'Metas'],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                aria-current={view === v ? 'page' : undefined}
                onClick={() => changeView(v)}
                className={`${control} px-6 text-sm font-medium ${
                  view === v
                    ? 'bg-[#5B21B6] text-white'
                    : 'text-[#645E78] hover:bg-[#F4F3F8]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Perfil do Usuário */}
          <button
            onClick={() => setSheet({ type: 'account' })}
            aria-label="Abrir conta"
            className={`${control} flex items-center gap-3 text-left`}
          >
            <div className="hidden text-right sm:block">
              <span className="block text-xs text-[#645E78]">Bom ter você aqui</span>
              <span className="text-sm font-medium">Olá, {data.name} ✳</span>
            </div>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#5B21B6] font-semibold text-white">
              {data.name.slice(0, 1).toUpperCase()}
            </span>
          </button>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-5xl px-5 pt-6 md:px-10 md:pt-10">
        {/* Banner de Boas-Vindas / Subtítulo da View */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold tracking-widest text-[#5B21B6]">
              {view === 'home'
                ? 'SEU DINHEIRO, COM CLAREZA'
                : view === 'invoice' || view === 'assistant'
                ? 'ESKGO PLUS'
                : 'CADA PASSO CONTA'}
            </span>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">
              {view === 'home'
                ? 'Tudo sob seu controle.'
                : view === 'cards'
                ? 'Sua carteira.'
                : view === 'invoice'
                ? 'Uma fatura, menos dúvidas.'
                : view === 'assistant'
                ? 'Vamos falar de dinheiro.'
                : 'Planos que saem do papel.'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {view === 'home' ? (
              <>
                <span className="hidden text-xs text-[#645E78] sm:inline">
                  {loadingData ? 'Sincronizando...' : 'Conectado ao Supabase'}
                </span>
                <button
                  onClick={() => changeView('assistant')}
                  aria-label="Seu Assistente: abrir conversa sobre suas finanças"
                  className={`${control} flex items-center gap-2 bg-[#5B21B6] px-4 text-sm font-medium text-white hover:bg-[#4C1D95]`}
                >
                  <Icon name="spark" className="h-4 w-4 text-[#A3E635]" />
                  <span>Seu Assistente</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => changeView(view === 'assistant' ? 'goals' : 'home')}
                className={`${control} flex shrink-0 items-center gap-1 border border-[#E5E3F0] bg-white px-4 text-sm text-[#645E78]`}
              >
                <Icon name="back" className="h-4 w-4" />
                <span>{view === 'assistant' ? 'Metas' : 'Início'}</span>
              </button>
            )}
          </div>
        </div>

        {/* ================================================================
            VIEW 1: HOME (VISÃO GERAL)
            ================================================================ */}
        {view === 'home' && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Coluna Esquerda (Saldo + Gastos do Mês + Ações + Transações) */}
            <div className="space-y-6 lg:col-span-7">
              {/* Card Principal de Saldo / Fluxo */}
              <section className="rounded-[32px] bg-[#5B21B6] p-6 text-white md:p-8">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/80">
                    {showCashflow ? 'Entradas vs. Saídas do mês' : 'Saldo atual'}
                  </span>
                  <button
                    aria-label={data.hidden ? 'Mostrar valores' : 'Ocultar valores'}
                    aria-pressed={data.hidden}
                    onClick={toggleHidden}
                    className={`${control} grid w-11 place-items-center text-white/80 hover:bg-white/10`}
                  >
                    <Icon name="eye" />
                  </button>
                </div>

                <div className="my-4">
                  {showCashflow ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="block text-xs text-[#A3E635]">↙ Entradas</span>
                        <span className="text-xl font-semibold md:text-2xl">
                          {data.hidden ? 'R$ •••' : money(incomeTotal)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-rose-300">↗ Saídas</span>
                        <span className="text-xl font-semibold md:text-2xl">
                          {data.hidden ? 'R$ •••' : money(total)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-3xl font-semibold tracking-tight md:text-4xl">
                      {data.hidden ? 'R$ •••••' : money(balance)}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-white/15 pt-4">
                  <span className="text-xs text-white/80 capitalize">
                    {showCashflow ? monthLabel(selectedMonth) : 'Mais clareza. Mais possibilidades.'}
                  </span>
                  <button
                    aria-label={
                      showCashflow ? 'Ver saldo atual' : 'Ver entradas e saídas do mês'
                    }
                    aria-pressed={showCashflow}
                    onClick={() => setShowCashflow((v) => !v)}
                    className={`${control} grid h-11 w-11 shrink-0 place-items-center border border-white/20 bg-white/10`}
                  >
                    <Icon name="arrow" className={showCashflow ? 'rotate-180' : ''} />
                  </button>
                </div>
              </section>

              {/* Resumo Mensal por Categoria */}
              <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-widest text-[#645E78]">
                    ESTE MÊS
                  </span>
                  <div className="relative">
                    <select
                      aria-label="Selecionar mês dos registros"
                      value={selectedMonth}
                      onChange={(e) => {
                        setSelectedMonth(e.target.value);
                        setAll(false);
                      }}
                      className={`${control} max-w-full appearance-none border border-[#E5E3F0] bg-[#F4F3F8] pl-4 pr-9 text-sm capitalize text-[#645E78]`}
                    >
                      {months.map((m) => (
                        <option key={m} value={m}>
                          {monthLabel(m)}
                        </option>
                      ))}
                    </select>
                    <Icon
                      name="down"
                      className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-[#645E78]"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-semibold">{money(total)}</span>
                  {difference !== null && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        difference <= 0
                          ? 'bg-[#A3E635]/30 text-[#181424]'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {difference <= 0 ? '↘' : '↗'} {Math.abs(difference)}%{' '}
                      {difference <= 0 ? 'menos' : 'mais'}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#645E78]">
                  em gastos registrados ·{' '}
                  {previousTotal ? 'vs. mês anterior' : 'sem registros no mês anterior'}
                </p>

                {/* Barra de Distribuição */}
                <div
                  className="my-6 flex h-3.5 gap-1 overflow-hidden rounded-full bg-[#F4F3F8]"
                  role="img"
                  aria-label={`Gastos por categoria: ${categories
                    .map((c, i) => `${c} ${money(sums[i])}`)
                    .join(', ')}`}
                >
                  {sums.map((s, i) => (
                    <span
                      key={i}
                      style={{
                        width: `${total ? (s / total) * 100 : 0}%`,
                        backgroundColor: colors[i],
                      }}
                    />
                  ))}
                </div>

                {/* Legenda */}
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#645E78]">
                  {categories.map((c, i) => (
                    <div key={c} className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: colors[i] }}
                      />
                      <span>{c}</span>
                      <strong className="text-[#181424]">
                        {total ? Math.round((sums[i] / total) * 100) : 0}%
                      </strong>
                    </div>
                  ))}
                </div>
              </section>

              {/* Atalhos Rápidos */}
              <section className="grid grid-cols-4 gap-3">
                {(
                  [
                    ['plus', 'Adicionar', () => setSheet({ type: 'expense' })],
                    ['file', 'Fatura', () => changeView('invoice')],
                    ['card', 'Cartões', () => changeView('cards')],
                    ['goal', 'Metas', () => changeView('goals')],
                  ] as const
                ).map(([icon, label, action], i) => (
                  <button
                    key={label}
                    onClick={action}
                    className={`${control} flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-[22px] px-2 text-sm md:flex-row md:gap-3 ${
                      i === 0
                        ? 'bg-[#5B21B6] font-medium text-white hover:bg-[#4C1D95]'
                        : 'border border-[#E5E3F0] bg-white hover:bg-[#F4F3F8]'
                    }`}
                  >
                    <Icon name={icon} />
                    <span>{label}</span>
                  </button>
                ))}
              </section>

              {/* Lista de Transações */}
              <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8">
                {sectionTitle(
                  'Últimas transações',
                  monthExpenses.length > 4
                    ? link(all ? 'Ver menos' : 'Ver todas', () => setAll(!all))
                    : undefined
                )}
                <p className="mb-4 text-[11px] font-semibold tracking-wider text-[#645E78]">
                  REGISTROS DO MÊS (TOQUE PARA EDITAR OU EXCLUIR)
                </p>

                {monthExpenses.length === 0 ? (
                  <div className="rounded-2xl bg-[#F4F3F8] p-6 text-center text-sm text-[#645E78]">
                    <p>Nenhum gasto registrado em {monthLabel(selectedMonth)}.</p>
                    <p className="mt-1">Clique em Adicionar acima para criar seu primeiro lançamento!</p>
                  </div>
                ) : (
                  <div>
                    {(all ? monthExpenses : monthExpenses.slice(0, 4)).map((e) => (
                      <button
                        key={e.id}
                        onClick={() => setSheet({ type: 'expense', id: e.id })}
                        className={`${control} flex w-full items-center gap-4 rounded-none border-b border-[#E5E3F0] py-4 text-left last:border-b-0 hover:bg-[#F4F3F8]`}
                      >
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#F4F3F8] text-[#5B21B6]">
                          <Icon
                            name={
                              e.category === 'Alimentação'
                                ? 'utensils'
                                : e.category === 'Lazer'
                                ? 'ticket'
                                : e.category === 'Transporte'
                                ? 'car'
                                : e.category === 'Moradia'
                                ? 'home'
                                : e.category === 'Assinaturas'
                                ? 'play'
                                : 'bag'
                            }
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-[#181424]">{e.name}</span>
                          <span className="text-xs text-[#645E78]">
                            {e.category} · {e.card}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block font-semibold text-[#181424]">
                            − {money(e.amount)}
                          </span>
                          <span className="text-xs text-[#645E78]">
                            {new Date(e.date + 'T12:00:00').toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'short',
                            })}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Coluna Direita (Cartões + Meta Principal) */}
            <div className="space-y-6 lg:col-span-5">
              {/* Resumo de Cartões */}
              <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8">
                {sectionTitle(
                  'Seus cartões',
                  <button
                    aria-label="Abrir cartões"
                    onClick={() => changeView('cards')}
                    className={`${control} grid w-11 place-items-center text-[#645E78] hover:bg-[#F4F3F8]`}
                  >
                    <Icon name="arrow" />
                  </button>
                )}

                {card ? (
                  <>
                    <button
                      aria-label="Ver carteira"
                      onClick={() => changeView('cards')}
                      className={`${control} relative mb-5 block w-full pt-3 text-left`}
                    >
                      <WalletCard card={card} compact />
                    </button>
                    <div className="flex items-center justify-between rounded-2xl bg-[#F4F3F8] p-4">
                      <span className="text-sm text-[#645E78]">Fatura atual</span>
                      <span className="text-lg font-semibold">{money(cardTotal(card))}</span>
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl bg-[#F4F3F8] p-6 text-center">
                    <p className="mb-4 text-sm text-[#645E78]">Nenhum cartão cadastrado ainda.</p>
                    <button
                      onClick={() => setSheet({ type: 'card' })}
                      className={`${control} bg-[#5B21B6] px-5 text-sm text-white`}
                    >
                      + Novo cartão
                    </button>
                  </div>
                )}
              </section>

              {/* Resumo de Meta */}
              <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8">
                <h2 className="mb-5 text-lg font-semibold">Sua próxima conquista</h2>

                {goal ? (
                  <div className="flex items-center gap-5">
                    <div
                      className="grid h-28 w-28 shrink-0 place-items-center rounded-full p-2"
                      style={{
                        background: `conic-gradient(#A3E635 ${Math.min(
                          percent(goal),
                          100
                        )}%, #E5E3F0 0)`,
                      }}
                    >
                      <div className="grid h-full w-full place-items-center rounded-full bg-white text-xl font-bold">
                        {percent(goal)}%
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="truncate text-lg font-semibold">{goal.name}</h3>
                      <p className="text-sm text-[#645E78]">{money(goal.saved)} guardados</p>
                      <div className="pt-2">{link('Ver metas', () => changeView('goals'))}</div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#F4F3F8] p-6 text-center">
                    <p className="mb-4 text-sm text-[#645E78]">
                      Você ainda não criou nenhuma meta.
                    </p>
                    <button
                      onClick={() => setSheet({ type: 'goal' })}
                      className={`${control} bg-[#5B21B6] px-5 text-sm text-white`}
                    >
                      + Criar meta
                    </button>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* ================================================================
            VIEW 2: CARTÕES
            ================================================================ */}
        {view === 'cards' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8">
                {data.cards.length > 0 ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {data.cards.map((c, i) => (
                        <button
                          key={c.id}
                          aria-pressed={activeCard === i}
                          onClick={() => setActiveCard(i)}
                          className={`${control} px-5 text-sm font-medium ${
                            activeCard === i
                              ? 'bg-[#5B21B6] text-white'
                              : 'bg-[#F4F3F8] text-[#645E78]'
                          }`}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>

                    <button
                      aria-label="Trocar cartão da frente"
                      className={`${control} relative w-full pt-6 text-left`}
                      onClick={() => setActiveCard((activeCard + 1) % data.cards.length)}
                    >
                      <WalletCard card={card} />
                    </button>

                    <p className="mt-3 text-center text-xs text-[#645E78]">
                      Toque na pilha para trocar o cartão
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-[#E5E3F0] pt-4">
                      {link('Editar cartão', () => setSheet({ type: 'card', id: card.id }))}
                      {link('Novo cartão', () => setSheet({ type: 'card' }))}
                    </div>
                  </>
                ) : (
                  <div className="py-8 text-center">
                    <p className="mb-4 text-sm text-[#645E78]">
                      Adicione seu primeiro cartão para acompanhar limites e faturas.
                    </p>
                    <button
                      onClick={() => setSheet({ type: 'card' })}
                      className={`${control} bg-[#5B21B6] px-6 text-sm font-medium text-white`}
                    >
                      + Adicionar cartão
                    </button>
                  </div>
                )}
              </section>

              {card && (
                <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8">
                  <span className="text-xs font-semibold tracking-widest text-[#645E78]">
                    Fatura atual · {card.name}
                  </span>
                  <p className="mt-2 text-3xl font-semibold">{money(cardTotal(card))}</p>

                  <div className="my-4 h-3 overflow-hidden rounded-full bg-[#F4F3F8]">
                    <div
                      className="h-full rounded-full bg-[#A3E635]"
                      style={{
                        width: `${Math.min((cardTotal(card) / card.limit) * 100, 100)}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-sm text-[#645E78]">
                    <span>{Math.round((cardTotal(card) / card.limit) * 100)}% do limite usado</span>
                    <span>Limite: {money(card.limit)}</span>
                  </div>

                  <div className="mt-5 rounded-2xl bg-[#F4F3F8] p-4 text-xs text-[#645E78]">
                    <strong className="block text-sm text-[#181424]">
                      Vence dia {card.due}
                    </strong>
                    As faturas são calculadas automaticamente com os gastos vinculados a este
                    cartão.
                  </div>
                </section>
              )}
            </div>

            {data.cards.length > 0 && (
              <div className="lg:col-span-5">
                <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8">
                  {sectionTitle('Próximas faturas')}
                  <div>
                    {data.cards.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSheet({ type: 'card', id: c.id })}
                        className="flex w-full min-w-0 items-center gap-3 border-b border-[#E5E3F0] py-5 text-left last:border-b-0 hover:bg-[#F4F3F8]"
                      >
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                            /sal[aá]rio/i.test(c.name)
                              ? 'bg-[#5B21B6] text-white'
                              : /viagem/i.test(c.name)
                              ? 'bg-[#181424] text-[#A3E635]'
                              : 'bg-[#EDE9FE] text-[#5B21B6]'
                          }`}
                        >
                          <Icon name="card" className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{c.name}</span>
                          <span className="text-xs text-[#645E78]">•• {c.last}</span>
                        </div>
                        <div className="text-right">
                          <span className="block font-semibold">{money(cardTotal(c))}</span>
                          <span className="text-xs text-[#645E78]">Dia {c.due}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            VIEW 3: METAS E ORÇAMENTO
            ================================================================ */}
        {view === 'goals' && (
          <>
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Orçamento Mensal */}
              <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8 lg:col-span-6">
                {sectionTitle('Seu mês', link('Ajustar teto', () => setSheet({ type: 'budget' })))}

                <span className="text-xs text-[#645E78]">Ainda pode gastar</span>
                <p className="mt-1 text-3xl font-semibold">
                  {money(Math.max(data.budget - total, 0))}
                </p>
                <p className="mt-1 text-xs text-[#645E78]">
                  de {money(data.budget)} planejados
                  {total > data.budget ? ` · ${money(total - data.budget)} acima do teto` : ''}
                </p>

                <div className="my-5 h-3 overflow-hidden rounded-full bg-[#F4F3F8]">
                  <div
                    className="h-full bg-[#A3E635]"
                    style={{ width: `${Math.min((total / data.budget) * 100, 100)}%` }}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {categories.map((c, i) => {
                    const ceiling = data.categoryBudgets?.[c] || [1400, 920, 250, 400, 230][i];
                    return (
                      <button
                        key={c}
                        onClick={() => setSheet({ type: 'budget', category: c, id: String(i) })}
                        className={`${tileControl} min-w-0 overflow-hidden border border-[#E5E3F0] bg-white p-4 text-left hover:bg-[#F4F3F8]`}
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{c}</span>
                          <span className="text-xs text-[#645E78]">
                            {Math.round((sums[i] / ceiling) * 100)}%
                          </span>
                        </div>
                        <span className="mt-1 block text-xs text-[#645E78]">
                          {money(sums[i])} de {money(ceiling)}
                        </span>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F4F3F8]">
                          <span
                            className="block h-full bg-[#A3E635]"
                            style={{ width: `${Math.min((sums[i] / ceiling) * 100, 100)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-4 text-xs text-[#645E78]">
                  Toque em uma categoria para ajustar seu teto.
                </p>
              </section>

              {/* Metas Financeiras */}
              <section className="rounded-[32px] border border-[#E5E3F0] bg-white p-6 md:p-8 lg:col-span-6">
                {sectionTitle(
                  'O que você está guardando',
                  <button
                    aria-label="Criar meta"
                    className={`${control} grid w-11 shrink-0 place-items-center bg-[#5B21B6] text-white`}
                    onClick={() => setSheet({ type: 'goal' })}
                  >
                    <Icon name="plus" />
                  </button>
                )}

                {goal ? (
                  <>
                    <div className="rounded-[24px] bg-[#F4F3F8] p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-xl font-semibold">{goal.name}</h3>
                          <p className="text-xs text-[#645E78]">Seu próximo grande capítulo.</p>
                        </div>
                        <button
                          aria-label="Editar meta principal"
                          onClick={() => setSheet({ type: 'editGoal', id: goal.id })}
                          className={`${control} grid h-10 w-10 place-items-center bg-white text-[#645E78] hover:text-[#5B21B6]`}
                        >
                          <Icon name="edit" className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-5 flex items-baseline justify-between">
                        <span className="text-2xl font-bold">{money(goal.saved)}</span>
                        <span className="text-sm font-semibold text-[#5B21B6]">
                          {percent(goal)}%
                        </span>
                      </div>

                      <div className="my-3 h-3 overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full bg-[#A3E635]"
                          style={{ width: `${Math.min(percent(goal), 100)}%` }}
                        />
                      </div>

                      <span className="text-xs text-[#645E78]">
                        de {money(goal.target)} ·{' '}
                        {new Date(goal.date + 'T12:00:00').toLocaleDateString('pt-BR', {
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>

                      <button
                        onClick={() => setSheet({ type: 'save', id: goal.id })}
                        className={`${control} mt-6 flex w-full items-center justify-center gap-2 bg-[#5B21B6] px-5 py-3 font-medium text-white`}
                      >
                        <Icon name="plus" className="h-4 w-4" />
                        <span>Guardar um valor</span>
                      </button>
                    </div>

                    {data.goals.length > 1 && (
                      <div className="mt-5 divide-y divide-[#E5E3F0]">
                        {data.goals.slice(1).map((g) => goalRow(g))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="rounded-2xl bg-[#F4F3F8] p-6 text-center text-sm text-[#645E78]">
                    Nenhuma meta criada ainda. Clique no botão + acima para criar seu primeiro
                    objetivo!
                  </div>
                )}
              </section>
            </div>

            {/* Banner CTA para o Assistente */}
            <button
              onClick={() => changeView('assistant')}
              className={`${tileControl} group mt-8 flex w-full items-center justify-between gap-3 overflow-hidden border border-[#E5E3F0] bg-white p-4 text-left text-[#181424] hover:border-[#5B21B6] md:p-6`}
            >
              <div>
                <span className="text-xs font-semibold tracking-widest text-[#5B21B6]">
                  ASSISTENTE ESKGO
                </span>
                <h3 className="mt-1 text-lg font-semibold">
                  Mais clareza para a próxima conquista.
                </h3>
                <p className="text-sm text-[#645E78]">
                  Converse sobre seus registros e seus planos.
                </p>
              </div>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#5B21B6] text-white transition-transform group-hover:translate-x-1">
                <Icon name="arrow" />
              </span>
            </button>
          </>
        )}

        {/* ================================================================
            VIEW 4: LEITURA DE FATURA
            ================================================================ */}
        {view === 'invoice' && (
          <Invoice
            cards={data.cards}
            confirm={async (items) => {
              if (!userId) return;
              const rows = items.map((i) => ({
                user_id: userId,
                title: i.name,
                amount: i.amount,
                type: 'expense',
                category: i.category,
                card_name: i.card,
                date: i.date,
              }));
              const { error } = await supabase.from('transactions').insert(rows);
              if (error) {
                setToast('Erro ao salvar itens da fatura.');
                return;
              }
              await loadUserData(userId);
              setSelectedMonth(today().slice(0, 7));
              setToast('Compras salvas no Supabase!');
            }}
          />
        )}

        {/* ================================================================
            VIEW 5: ASSISTENTE FINANCEIRO
            ================================================================ */}
        {view === 'assistant' && <Assistant data={{ ...data, expenses: monthExpenses }} />}
      </main>

      {/* Rodapé Desktop */}
      <footer className="mx-auto mt-12 hidden max-w-5xl items-center justify-between border-t border-[#E5E3F0] px-10 pt-6 text-xs text-[#645E78] md:flex">
        <span>Seu assistente financeiro para grandes conquistas.</span>
        <span>Sincronizado com Supabase</span>
      </footer>

      {/* Navegação Inferior Mobile */}
      <nav
        aria-label="Navegação rápida"
        className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#E5E3F0] bg-white/95 p-2 shadow-lg backdrop-blur-md md:hidden"
      >
        {(
          [
            ['home', 'Home', 'home'],
            ['goals', 'Metas', 'goal'],
            ['assistant', 'Assistente', 'spark'],
            ['cards', 'Cartões', 'card'],
            ['profile', 'Perfil', 'user'],
          ] as const
        ).map(([key, label, icon]) => {
          const active = sheet?.type === 'account' ? key === 'profile' : key === view;
          return (
            <button
              key={key}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              onClick={() =>
                key === 'profile' ? setSheet({ type: 'account' }) : changeView(key)
              }
              className={`${control} grid h-[50px] w-[50px] shrink-0 place-items-center`}
            >
              <span
                className={`grid shrink-0 place-items-center rounded-full ${
                  key === 'assistant'
                    ? 'h-[50px] w-[50px] bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white ring-2 ring-[#A3E635]'
                    : `h-[42px] w-[42px] ${
                        active ? 'bg-[#5B21B6] text-white' : 'bg-[#F4F3F8] text-[#645E78]'
                      }`
                }`}
              >
                <Icon name={icon} className={key === 'assistant' ? '!h-6 !w-6' : ''} />
              </span>
            </button>
          );
        })}
      </nav>

      {/* Notificação Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#181424] px-5 py-3 text-sm text-white shadow-lg md:bottom-8"
        >
          {toast}
        </div>
      )}

      {/* ==================================================================
          MODAIS / SHEETS DE AÇÃO (CRUD)
          ================================================================== */}
      {sheet && (
        <SheetDialog
          close={() => setSheet(null)}
          title={
            sheet.type === 'expense'
              ? sheet.id
                ? 'Editar compra'
                : 'Adicionar gasto'
              : sheet.type === 'card'
              ? sheet.id
                ? 'Editar cartão'
                : 'Novo cartão'
              : sheet.type === 'goal'
              ? 'Nova meta'
              : sheet.type === 'editGoal'
              ? 'Editar meta'
              : sheet.type === 'save'
              ? 'Mais perto da conquista'
              : sheet.type === 'budget'
              ? sheet.category || 'Seu teto do mês'
              : sheet.type === 'logout'
              ? 'Deseja sair?'
              : 'Seu perfil'
          }
        >
          {sheet.type === 'logout' ? (
            <div className="space-y-6">
              <p className="text-sm text-[#645E78]">
                Sua sessão será encerrada com segurança. Seus dados continuam salvos na sua conta.
              </p>
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  setSheet(null);
                }}
                className={`${control} w-full bg-[#5B21B6] p-3 font-medium text-white`}
              >
                Sair da conta
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4">
              {/* Cabeçalho do Perfil */}
              {sheet.type === 'account' && (
                <div className="mb-2 flex items-center gap-4 rounded-2xl bg-[#F4F3F8] p-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#5B21B6] text-lg font-semibold text-white">
                    {data.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <strong className="block truncate text-base">{data.name}</strong>
                    <span className="block truncate text-xs text-[#645E78]">{data.email}</span>
                  </div>
                </div>
              )}

              {/* Campo Nome */}
              {(sheet.type === 'expense' ||
                sheet.type === 'goal' ||
                sheet.type === 'editGoal' ||
                sheet.type === 'card' ||
                sheet.type === 'account') && (
                <Field
                  label={
                    sheet.type === 'expense'
                      ? 'Nome da compra'
                      : sheet.type === 'card'
                      ? 'Apelido do cartão'
                      : sheet.type === 'account'
                      ? 'Seu nome'
                      : 'Nome da conquista'
                  }
                >
                  <input
                    autoComplete="off"
                    className={input}
                    name="name"
                    required
                    maxLength={48}
                    defaultValue={
                      sheet.type === 'expense'
                        ? edited?.name
                        : sheet.type === 'card'
                        ? editedCard?.name
                        : sheet.type === 'editGoal'
                        ? editedGoal?.name
                        : sheet.type === 'account'
                        ? data.name
                        : ''
                    }
                    placeholder={sheet.type === 'expense' ? 'Ex.: Mercado' : 'Digite um nome'}
                  />
                </Field>
              )}

              {/* Campo Valor */}
              {sheet.type !== 'account' && (
                <Field
                  label={
                    sheet.type === 'card'
                      ? 'Limite do cartão (R$)'
                      : sheet.type === 'goal' || sheet.type === 'editGoal'
                      ? 'Quanto quer guardar? (R$)'
                      : sheet.type === 'budget'
                      ? 'Teto mensal (R$)'
                      : sheet.type === 'save'
                      ? 'Quanto vai guardar? (R$)'
                      : 'Valor da compra (R$)'
                  }
                >
                  <input
                    className={`${input} text-2xl`}
                    name="amount"
                    type="number"
                    inputMode="decimal"
                    min=".01"
                    step=".01"
                    required
                    defaultValue={
                      sheet.type === 'expense'
                        ? edited?.amount
                        : sheet.type === 'card'
                        ? editedCard?.limit
                        : sheet.type === 'editGoal'
                        ? editedGoal?.target
                        : sheet.type === 'budget'
                        ? sheet.category
                          ? data.categoryBudgets?.[sheet.category] ||
                            [1400, 920, 250, 400, 230][Number(sheet.id) || 0]
                          : data.budget
                        : sheet.type === 'save'
                        ? 500
                        : undefined
                    }
                    placeholder="0,00"
                  />
                </Field>
              )}

              {/* Campos Específicos: Despesa */}
              {sheet.type === 'expense' && (
                <>
                  <Field label="Categoria">
                    <select
                      className={input}
                      name="category"
                      defaultValue={edited?.category || categories[0]}
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Forma de pagamento">
                    <select
                      className={input}
                      name="card"
                      defaultValue={edited?.card || 'Pix / dinheiro'}
                    >
                      {['Pix / dinheiro', ...data.cards.map((c) => c.name)].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Data">
                    <input
                      className={input}
                      name="date"
                      type="date"
                      required
                      defaultValue={edited?.date || today()}
                      max={today()}
                    />
                  </Field>
                </>
              )}

              {/* Campos Específicos: Cartão */}
              {sheet.type === 'card' && (
                <>
                  <Field label="Últimos 4 dígitos">
                    <input
                      className={input}
                      name="last"
                      maxLength={4}
                      pattern="\d{4}"
                      required
                      defaultValue={editedCard?.last || ''}
                      placeholder="0000"
                    />
                  </Field>

                  <Field label="Valor já utilizado na fatura (R$)">
                    <input
                      className={input}
                      name="base"
                      type="number"
                      min="0"
                      step=".01"
                      defaultValue={editedCard?.base || 0}
                      required
                    />
                  </Field>

                  <Field label="Dia de vencimento">
                    <input
                      className={input}
                      name="due"
                      type="number"
                      min="1"
                      max="31"
                      required
                      defaultValue={editedCard?.due || 8}
                    />
                  </Field>
                </>
              )}

              {/* Campos Específicos: Meta */}
              {(sheet.type === 'goal' || sheet.type === 'editGoal') && (
                <Field label="Previsão para alcançar">
                  <input
                    className={input}
                    name="date"
                    type="date"
                    required
                    defaultValue={editedGoal?.date || '2027-12-01'}
                  />
                </Field>
              )}

              {/* Texto Informativo: Guardar na Meta */}
              {sheet.type === 'save' && (
                <p className="text-sm text-[#645E78]">
                  Para <strong>{data.goals.find((g) => g.id === sheet.id)?.name}</strong>. O valor
                  será somado ao seu progresso.
                </p>
              )}

              {/* Configurações da Conta */}
              {sheet.type === 'account' && (
                <>
                  <button
                    type="button"
                    aria-pressed={data.hidden}
                    onClick={toggleHidden}
                    className={`${control} flex items-center justify-between rounded-2xl bg-[#F4F3F8] px-4 text-sm`}
                  >
                    <span>Ocultar saldo</span>
                    <strong className="text-[#5B21B6]">
                      {data.hidden ? 'Ativado' : 'Desativado'}
                    </strong>
                  </button>
                  <p className="text-xs text-[#645E78]">
                    Conta conectada ao Supabase. Todos os seus dados estão protegidos por senha.
                  </p>
                </>
              )}

              {/* Botão Principal de Submit */}
              <button
                type="submit"
                className={`${control} mt-1 flex items-center justify-center gap-2 bg-[#5B21B6] px-6 py-3 font-medium text-white hover:bg-[#4C1D95]`}
              >
                {sheet.type === 'save' ? 'Guardar valor' : 'Salvar'}
              </button>

              {/* Ações Destrutivas / Logout */}
              {sheet.type === 'expense' && sheet.id && (
                <button
                  type="button"
                  onClick={() => deleteExpense(sheet.id!)}
                  className={`${control} text-sm text-red-600 hover:bg-red-50`}
                >
                  Excluir compra
                </button>
              )}
              {sheet.type === 'card' && sheet.id && (
                <button
                  type="button"
                  onClick={() => deleteCard(sheet.id!)}
                  className={`${control} text-sm text-red-600 hover:bg-red-50`}
                >
                  Excluir cartão
                </button>
              )}
              {sheet.type === 'editGoal' && sheet.id && (
                <button
                  type="button"
                  onClick={() => deleteGoal(sheet.id!)}
                  className={`${control} text-sm text-red-600 hover:bg-red-50`}
                >
                  Excluir meta
                </button>
              )}
              {sheet.type === 'account' && (
                <button
                  type="button"
                  onClick={() => setSheet({ type: 'logout' })}
                  className={`${control} border border-[#E5E3F0] text-sm text-[#645E78] hover:bg-[#F4F3F8]`}
                >
                  Sair da conta
                </button>
              )}
            </form>
          )}
        </SheetDialog>
      )}
    </div>
  );
}
