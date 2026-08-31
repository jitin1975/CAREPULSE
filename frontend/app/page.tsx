import Link from "next/link";
import { ArrowRight, Cpu, Database, HeartPulse, Layers3 } from "lucide-react";
import Logo from "@/components/ui/Logo";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

const FLOW_STEPS = [
  {
    icon: Database,
    title: "Patient Data",
    description: "Physiological and clinical data sources, unified into one stream.",
  },
  {
    icon: Cpu,
    title: "Intelligent Processing",
    description: "AI-driven validation, filtering, and analysis of incoming data.",
  },
  {
    icon: HeartPulse,
    title: "Patient Health State",
    description: "A continuously updated picture of current condition and trends.",
  },
  {
    icon: Layers3,
    title: "Digital Twin",
    description: "A living computational model of each patient's health trajectory.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-10 border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <nav className="flex items-center gap-3">
            <Link href="/login" className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">
              Login
            </Link>
            <Link href="/register">
              <Button size="md">Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-40 h-[560px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(37,99,235,0.10),rgba(20,184,166,0.06)_45%,transparent_75%)]"
          />
          <div className="relative mx-auto max-w-4xl px-6 pt-24 pb-20 text-center">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-slate-600">
              Digital Health Intelligence Platform
            </span>

            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
              Care<span className="bg-gradient-to-r from-blue-600 to-teal-500 bg-clip-text text-transparent">Pulse</span> Twin
            </h1>

            <p className="mt-4 text-lg font-medium text-slate-700 sm:text-xl">
              AI-Powered Patient Monitoring &amp; Digital Health Intelligence
            </p>

            <p className="mx-auto mt-5 max-w-2xl text-balance text-base leading-relaxed text-slate-500">
              CarePulse Twin is being built to bring together real-time physiological and clinical
              data into a single intelligent view of patient health — laying the groundwork for
              predictive, personalized care through a living digital twin of every patient.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register">
                <Button size="lg" className="w-full sm:w-auto">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                  Login
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-slate-100 bg-slate-50/60">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                How CarePulse Works
              </h2>
              <p className="mt-3 text-sm text-slate-500">
                The pipeline CarePulse Twin is being built around — these capabilities are on our
                roadmap and not yet active in this preview.
              </p>
            </div>

            <div className="mt-12 flex flex-col items-stretch gap-4 lg:flex-row lg:items-center">
              {FLOW_STEPS.map((step, i) => (
                <div key={step.title} className="flex items-center gap-4 lg:flex-1">
                  <Card className="flex w-full flex-col gap-3 p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-teal-50 text-blue-600">
                      <step.icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                    <p className="text-xs leading-relaxed text-slate-500">{step.description}</p>
                    <span className="mt-auto inline-flex w-fit items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                      Coming soon
                    </span>
                  </Card>
                  {i < FLOW_STEPS.length - 1 && (
                    <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-300 lg:block" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-100">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
          <Logo />
          <p className="text-xs text-slate-400">© 2026 CarePulse Twin. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
