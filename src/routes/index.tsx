import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CarFront, Zap, ShieldCheck, QrCode, Clock, BarChart3, MapPin, Sparkles } from "lucide-react";
import heroImg from "@/assets/hero-parking.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ParkPilot — Smart Parking Made Simple" },
      { name: "description", content: "Book, pay, and track parking in real time. Built for modern lots, campuses, and cities." },
    ],
  }),
  component: Landing,
});

function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><CarFront className="h-4 w-4" /></span>
          ParkPilot
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#stats" className="hover:text-foreground">Numbers</a>
          <a href="#testimonials" className="hover:text-foreground">Customers</a>
          <a href="#contact" className="hover:text-foreground">Contact</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/auth"><Button variant="ghost" size="sm">Sign in</Button></Link>
          <Link to="/auth"><Button size="sm">Get started</Button></Link>
        </div>
      </div>
    </header>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <Nav />
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Smart Parking · v1.0
            </span>
            <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
              Parking, <span className="bg-gradient-hero bg-clip-text text-transparent">reimagined</span> for modern cities.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Reserve any slot in seconds, pay by the hour, and enter with a QR ticket. Operators get live occupancy, revenue, and utilization — in one dashboard.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/auth"><Button size="lg" className="shadow-elegant">Start booking free</Button></Link>
              <a href="#features"><Button size="lg" variant="outline">See features</Button></a>
            </div>
            <div className="flex items-center gap-6 pt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-success" /> Secure by design</div>
              <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> Live availability</div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-hero opacity-20 blur-3xl" />
            <img src={heroImg} alt="Smart parking illustration" width={1600} height={1200} className="relative rounded-2xl border border-border shadow-elegant" />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section id="stats" className="border-y border-border bg-secondary/40 py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 md:grid-cols-4">
          {[
            { n: "40+", l: "Slots managed" },
            { n: "99.9%", l: "Uptime" },
            { n: "<2s", l: "Booking time" },
            { n: "24/7", l: "Live monitoring" },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div className="text-3xl font-bold text-foreground">{s.n}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl font-bold tracking-tight">Everything a modern parking lot needs</h2>
          <p className="mt-4 text-muted-foreground">Built for operators, drivers, and EV fleets alike.</p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { i: MapPin, t: "Live slot map", d: "Real-time color-coded layout across floors." },
            { i: QrCode, t: "QR entry", d: "Contactless entry with an auto-generated ticket." },
            { i: Zap, t: "EV-ready", d: "Dedicated EV charging bays with premium pricing." },
            { i: Clock, t: "Auto billing", d: "Per-hour rates for bike, car, and EV." },
            { i: BarChart3, t: "Analytics", d: "Revenue, utilization, and peak-hour insights." },
            { i: ShieldCheck, t: "Secure auth", d: "Role-based access with row-level security." },
          ].map((f) => (
            <Card key={f.t} className="p-6 bg-gradient-card border-border/60 shadow-soft transition hover:-translate-y-0.5 hover:shadow-elegant">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.i className="h-5 w-5" />
              </div>
              <h3 className="font-semibold">{f.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.d}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="border-t border-border bg-secondary/40 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold">Trusted by operators and drivers</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { q: "Setup took an afternoon. Occupancy went up 22% in month one.", a: "Anita R.", r: "Facility Manager" },
              { q: "The QR entry is a game-changer for our residents.", a: "Rahul S.", r: "Society Admin" },
              { q: "Finally an EV-friendly parking app. My charger, my slot.", a: "Priya M.", r: "EV Driver" },
            ].map((t) => (
              <Card key={t.a} className="p-6 bg-card border-border/60">
                <p className="text-sm leading-relaxed">"{t.q}"</p>
                <div className="mt-4 text-sm">
                  <div className="font-medium">{t.a}</div>
                  <div className="text-muted-foreground">{t.r}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="mx-auto max-w-4xl px-6 py-24 text-center">
        <h2 className="text-3xl font-bold">Ready to park smarter?</h2>
        <p className="mt-3 text-muted-foreground">Create your account and reserve a slot in under a minute.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/auth"><Button size="lg" className="shadow-elegant">Create free account</Button></Link>
          <a href="mailto:hello@parkpilot.app"><Button size="lg" variant="outline">Contact sales</Button></a>
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 text-sm text-muted-foreground md:flex-row">
          <div>© {new Date().getFullYear()} ParkPilot. All rights reserved.</div>
          <div className="flex gap-6"><a href="#" className="hover:text-foreground">Privacy</a><a href="#" className="hover:text-foreground">Terms</a></div>
        </div>
      </footer>
    </div>
  );
}
