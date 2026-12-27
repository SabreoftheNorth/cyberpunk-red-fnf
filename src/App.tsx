import {
  Crosshair,
  Shield,
  Database,
  Terminal,
} from 'lucide-react'

const modules = [
  {
    name: 'Battlefield Engine',
    icon: Crosshair,
    phase: 'Phase 1',
  },
  {
    name: 'Combatant Management',
    icon: Shield,
    phase: 'Phase 2',
  },
  {
    name: 'Combat Resolution',
    icon: Terminal,
    phase: 'Phase 3',
  },
  {
    name: 'Encounter Database',
    icon: Database,
    phase: 'Phase 5',
  },
]

function App() {
  return (
    <main className="min-h-screen bg-[#0b0e14] text-slate-200">
      <header className="border-b border-red-900 bg-[#11151d] px-8 py-5">
        <div className="text-xs tracking-[0.3em] text-red-500">
          CYBERPUNK RED
        </div>

        <h1 className="mt-1 text-2xl font-bold tracking-wider">
          FRIDAY NIGHT FIREFIGHT
        </h1>
      </header>

      <section className="mx-auto max-w-5xl px-8 py-16">
        <div className="mb-3 font-mono text-xs tracking-widest text-cyan-400">
          // SYSTEM INITIALIZATION
        </div>

        <h2 className="text-4xl font-bold">
          Tactical Combat Interface
        </h2>

        <p className="mt-4 max-w-2xl text-slate-400">
          A local-first tactical combat companion powered by
          Cyberpunk RED's Friday Night Firefight mechanics.
        </p>

        <div className="mt-8 border-l-2 border-yellow-500 bg-yellow-500/5 p-4">
          <p className="font-mono text-sm text-yellow-400">
            DEVELOPMENT STATUS: PHASE 0
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Project foundation and system architecture.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {modules.map(({ name, icon: Icon, phase }) => (
            <div
              key={name}
              className="border border-slate-800 bg-[#141923] p-6"
            >
              <Icon
                size={24}
                className="mb-4 text-red-500"
              />

              <h3 className="font-semibold">{name}</h3>

              <div className="mt-3 flex justify-between font-mono text-xs">
                <span className="text-slate-500">{phase}</span>
                <span className="text-yellow-500">PENDING</span>
              </div>
            </div>
          ))}
        </div>

        <footer className="mt-12 flex justify-between border-t border-slate-800 pt-4 font-mono text-xs text-slate-500">
          <span>FNF ENGINE // v0.0.1</span>
          <span>LOCAL-FIRST SYSTEM</span>
        </footer>
      </section>
    </main>
  )
}

export default App
