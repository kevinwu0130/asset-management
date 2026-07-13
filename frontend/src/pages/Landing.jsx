import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ParticleField from '../components/ParticleField'

// ---- 滾動進入視野時觸發 reveal 動畫 ----
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('[data-reveal]')
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('revealed')
            io.unobserve(e.target)
          }
        }
      },
      { threshold: 0.15 }
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
}

// ---- 打字機效果 ----
function Typewriter({ phrases }) {
  const [text, setText] = useState('')
  const [idx, setIdx] = useState(0)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const current = phrases[idx % phrases.length]
    const timeout = setTimeout(
      () => {
        if (!deleting) {
          const next = current.slice(0, text.length + 1)
          setText(next)
          if (next === current) setTimeout(() => setDeleting(true), 1600)
        } else {
          const next = current.slice(0, text.length - 1)
          setText(next)
          if (next === '') {
            setDeleting(false)
            setIdx(i => i + 1)
          }
        }
      },
      deleting ? 45 : 110
    )
    return () => clearTimeout(timeout)
  }, [text, deleting, idx, phrases])

  return (
    <span className="text-cyan-300">
      {text}
      <span className="animate-caret border-r-2 border-cyan-300 ml-0.5" aria-hidden="true" />
    </span>
  )
}

// ---- 數字滾動計數器 ----
function Counter({ to, suffix = '', duration = 1800 }) {
  const ref = useRef(null)
  const [val, setVal] = useState(0)

  useEffect(() => {
    const el = ref.current
    let raf
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        io.disconnect()
        const start = performance.now()
        const tick = now => {
          const p = Math.min((now - start) / duration, 1)
          const eased = 1 - Math.pow(1 - p, 3)
          setVal(Math.round(to * eased))
          if (p < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      },
      { threshold: 0.5 }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to, duration])

  return (
    <span ref={ref}>
      {val.toLocaleString()}
      {suffix}
    </span>
  )
}

// ---- 3D 傾斜卡片（跟隨滑鼠 + 光暈）----
function TiltCard({ children, className = '' }) {
  const ref = useRef(null)

  function onMove(e) {
    const el = ref.current
    const rect = el.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    el.style.transform = `perspective(900px) rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 14}deg) scale(1.02)`
    el.style.setProperty('--mx', `${x * 100}%`)
    el.style.setProperty('--my', `${y * 100}%`)
  }
  function onLeave() {
    ref.current.style.transform = 'perspective(900px) rotateY(0) rotateX(0) scale(1)'
  }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`tilt-card transition-transform duration-200 will-change-transform ${className}`}
    >
      {children}
    </div>
  )
}

// ---- 滑鼠聚光燈卡片 ----
function SpotlightCard({ icon, title, desc, delay = 0 }) {
  const ref = useRef(null)
  function onMove(e) {
    const rect = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--sx', `${e.clientX - rect.left}px`)
    ref.current.style.setProperty('--sy', `${e.clientY - rect.top}px`)
  }
  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      data-reveal
      style={{ transitionDelay: `${delay}ms` }}
      className="spotlight-card group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm hover:border-cyan-400/40 transition-colors"
    >
      <div className="relative z-10">
        <div className="text-3xl mb-4 group-hover:scale-125 group-hover:-rotate-6 transition-transform duration-300 inline-block">
          {icon}
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
      </div>
    </div>
  )
}

const FEATURES = [
  { icon: '📦', title: '資產全生命週期', desc: '從採購、領用、保管到報廢，每一次異動都自動寫入履歷，資產去向一目了然。' },
  { icon: '🔄', title: '借還流程管理', desc: '線上申請、主管審核、到期提醒、歸還確認，流程數位化不再靠紙本簽核。' },
  { icon: '📊', title: '即時儀表板', desc: '資產分佈、狀態統計、保固到期預警，關鍵指標一眼掌握，決策更有依據。' },
  { icon: '📱', title: 'QR Code 盤點', desc: '每筆資產自動產生 QR Code，手機掃描即可查看與盤點，效率翻倍。' },
  { icon: '📥', title: '批次匯入匯出', desc: 'CSV 一鍵匯入千筆資產、隨時匯出報表，與既有 Excel 流程無縫接軌。' },
  { icon: '🔐', title: '三層權限控管', desc: 'ADMIN / MANAGER / USER 角色分級，敏感操作留下軌跡，安全又合規。' },
]

const STEPS = [
  { n: '01', title: '登錄資產', desc: '建立資產編號、分類、地點與保管人' },
  { n: '02', title: '申請借用', desc: '同仁線上提出借用申請' },
  { n: '03', title: '主管審核', desc: '一鍵核准，系統自動通知' },
  { n: '04', title: '歸還盤點', desc: '掃碼歸還，履歷自動更新' },
]

export default function Landing() {
  useReveal()
  const [scrollP, setScrollP] = useState(0)

  useEffect(() => {
    function onScroll() {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setScrollP(max > 0 ? window.scrollY / max : 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-white overflow-x-hidden">
      {/* 滾動進度條 */}
      <div
        className="fixed top-0 left-0 h-1 z-50 bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-[width] duration-100"
        style={{ width: `${scrollP * 100}%` }}
      />

      {/* 導覽列 */}
      <nav className="fixed top-0 inset-x-0 z-40 backdrop-blur-md bg-slate-950/60 border-b border-white/5">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg">
            <span className="text-2xl">📋</span>
            <span className="bg-gradient-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent">AssetFlow</span>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <a href="#features" className="hidden sm:block text-slate-300 hover:text-white transition-colors">功能</a>
            <a href="#workflow" className="hidden sm:block text-slate-300 hover:text-white transition-colors">流程</a>
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 font-medium hover:shadow-lg hover:shadow-cyan-500/30 hover:scale-105 transition-all"
            >
              登入系統
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative min-h-screen flex items-center">
        <ParticleField />
        {/* 背景光暈 */}
        <div className="absolute -top-40 -left-40 w-[32rem] h-[32rem] bg-indigo-600/20 rounded-full blur-3xl animate-blob" />
        <div className="absolute -bottom-40 -right-40 w-[32rem] h-[32rem] bg-cyan-500/20 rounded-full blur-3xl animate-blob [animation-delay:2s]" />

        <div className="relative z-10 max-w-6xl mx-auto px-6 pt-24 pb-16 grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 text-xs font-medium mb-6 animate-fade-up">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping-slow" />
              企業級資產管理平台
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold leading-tight mb-6 animate-fade-up [animation-delay:150ms]">
              讓每一筆資產
              <br />
              <span className="animate-gradient-text bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-[length:200%_auto] bg-clip-text text-transparent">
                盡在掌握
              </span>
            </h1>
            <p className="text-lg text-slate-400 mb-4 animate-fade-up [animation-delay:300ms]">
              一站式管理你的{' '}
              <Typewriter phrases={['筆電與設備', '借用與歸還', '保固與維護', '盤點與報表']} />
            </p>
            <p className="text-slate-500 mb-10 animate-fade-up [animation-delay:400ms]">
              資產 CRUD、生命週期履歷、QR Code 盤點、借還審核流程，全部整合在一個現代化平台。
            </p>
            <div className="flex flex-wrap gap-4 animate-fade-up [animation-delay:500ms]">
              <Link
                to="/login"
                className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 font-semibold text-lg hover:shadow-xl hover:shadow-cyan-500/40 hover:scale-105 active:scale-95 transition-all"
              >
                立即開始 →
              </Link>
              <a
                href="#features"
                className="px-8 py-3.5 rounded-xl border border-white/15 bg-white/5 font-semibold text-lg hover:bg-white/10 hover:border-white/30 transition-all"
              >
                了解更多
              </a>
            </div>
          </div>

          {/* 3D 傾斜的儀表板模擬卡片 */}
          <TiltCard className="hidden lg:block">
            <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800/60 p-6 shadow-2xl shadow-indigo-500/10 animate-float">
              <div className="flex items-center justify-between mb-5">
                <div className="text-sm font-semibold text-slate-300">📊 資產儀表板</div>
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-400/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-400/70" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-5">
                {[
                  ['總資產', '1,284', 'text-indigo-300'],
                  ['借用中', '96', 'text-cyan-300'],
                  ['待審核', '7', 'text-amber-300'],
                ].map(([label, num, color]) => (
                  <div key={label} className="rounded-xl bg-white/5 border border-white/10 p-3">
                    <div className="text-xs text-slate-500 mb-1">{label}</div>
                    <div className={`text-xl font-bold ${color}`}>{num}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-end gap-2 h-28 mb-4">
                {[40, 65, 50, 80, 60, 95, 70, 88, 55, 75].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md bg-gradient-to-t from-indigo-500/70 to-cyan-400/70 animate-bar-grow origin-bottom"
                    style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>近 10 個月資產成長</span>
                <span className="text-emerald-400 font-medium">▲ 23.6%</span>
              </div>
            </div>
          </TiltCard>
        </div>

        {/* 往下捲動提示 */}
        <a
          href="#stats"
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-slate-500 hover:text-cyan-300 transition-colors animate-bounce"
          aria-label="往下捲動"
        >
          ⌄
        </a>
      </header>

      {/* 數據統計 */}
      <section id="stats" className="relative border-y border-white/5 bg-white/[0.02]">
        <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[
            [1284, '+', '追蹤資產數'],
            [98, '%', '盤點準確率'],
            [3600, '+', '借還紀錄'],
            [24, '/7', '雲端可用性'],
          ].map(([num, suffix, label], i) => (
            <div key={label} data-reveal style={{ transitionDelay: `${i * 100}ms` }}>
              <div className="text-4xl font-extrabold bg-gradient-to-r from-indigo-300 to-cyan-300 bg-clip-text text-transparent mb-2">
                <Counter to={num} suffix={suffix} />
              </div>
              <div className="text-sm text-slate-500">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 功能特色 */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-14" data-reveal>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            為什麼選擇 <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">AssetFlow</span>
          </h2>
          <p className="text-slate-400">把滑鼠移到卡片上試試看 ✨</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <SpotlightCard key={f.title} {...f} delay={i * 80} />
          ))}
        </div>
      </section>

      {/* 流程 */}
      <section id="workflow" className="relative border-y border-white/5 bg-white/[0.02] py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14" data-reveal>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">四步驟，資產管理不再混亂</h2>
            <p className="text-slate-400">從登錄到歸還，每一步都有系統把關</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                data-reveal
                style={{ transitionDelay: `${i * 120}ms` }}
                className="relative rounded-2xl border border-white/10 bg-slate-900/60 p-6 hover:-translate-y-2 hover:border-indigo-400/40 hover:shadow-lg hover:shadow-indigo-500/20 transition-all duration-300"
              >
                <div className="text-5xl font-extrabold text-white/5 absolute top-4 right-5 select-none">{s.n}</div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center font-bold mb-4">
                  {i + 1}
                </div>
                <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden py-28 text-center">
        <ParticleField density={40} />
        <div className="relative z-10 max-w-2xl mx-auto px-6" data-reveal>
          <h2 className="text-3xl sm:text-5xl font-extrabold mb-6">
            準備好
            <span className="animate-gradient-text bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-[length:200%_auto] bg-clip-text text-transparent">
              {' '}掌握每一筆資產{' '}
            </span>
            了嗎？
          </h2>
          <p className="text-slate-400 mb-10">立即登入，體驗現代化的資產管理流程。</p>
          <Link
            to="/login"
            className="inline-block px-10 py-4 rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 font-bold text-lg hover:shadow-2xl hover:shadow-cyan-500/40 hover:scale-110 active:scale-95 transition-all animate-glow"
          >
            立即登入 →
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-sm text-slate-600">
        📋 AssetFlow — 資產管理系統 · Built with React + Tailwind
      </footer>
    </div>
  )
}
