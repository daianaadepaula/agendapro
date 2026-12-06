import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lock,
  Scissors,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { apiMock } from '@/services/apiMock';
import { useStore } from '@/store/useStore';
import type { Provider, Service } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { BookingFlow } from '@/components/booking/BookingFlow';
import { MyAppointments } from '@/components/client/MyAppointments';
import { formatCurrency } from '@/utils/formatCurrency';

export function LandingPage() {
  const { preselectBooking, setLoginModalOpen } = useStore();
  const [services, setServices] = useState<Service[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  useEffect(() => {
    apiMock.getServices().then(setServices);
    apiMock.getProviders().then(setProviders);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['Todos', ...unique];
  }, [services]);

  const filteredServices = useMemo(
    () =>
      selectedCategory === 'Todos'
        ? services
        : services.filter((s) => s.category === selectedCategory),
    [services, selectedCategory]
  );

  const scrollToBooking = () => {
    const el = document.getElementById('agendar');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookService = (serviceId: string) => {
    preselectBooking({ serviceId, providerId: null });
    scrollToBooking();
  };

  const handleBookProvider = (providerId: string) => {
    preselectBooking({ providerId, serviceId: null });
    scrollToBooking();
  };

  return (
    <div className="bg-slate-950 text-slate-100">
      {/* HERO SECTION */}
      <section
        id="inicio"
        className="relative overflow-hidden border-b border-slate-800/70 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-teal-900/25 via-slate-950 to-slate-950"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1.5 text-xs font-semibold text-teal-300">
                <Sparkles className="h-3.5 w-3.5" />
                Agendamento Online • Horários em Tempo Real
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
                Reserve seu atendimento em{' '}
                <span className="bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
                  menos de 1 minuto
                </span>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-slate-400 leading-relaxed">
                Escolha o serviço ideal, selecione o profissional da sua preferência e garanta
                seu horário sem ligações, espera ou conflitos de agenda.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a href="#agendar">
                  <Button size="lg" className="shadow-lg shadow-teal-600/25">
                    Agendar Horário Agora
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </a>
                <a href="#servicos">
                  <Button size="lg" variant="outline">
                    Explorar Serviços
                  </Button>
                </a>
              </div>

              {/* Trust Indicators */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg">
                <div>
                  <p className="text-2xl font-bold text-white flex items-center gap-1">
                    4.8 <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  </p>
                  <p className="text-xs text-slate-400">Avaliação média</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{providers.length || 3}+</p>
                  <p className="text-xs text-slate-400">Especialistas</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">0%</p>
                  <p className="text-xs text-slate-400">Choque de horários</p>
                </div>
              </div>
            </div>

            {/* Hero Right Live Card */}
            <div className="lg:col-span-5">
              <Card className="border-slate-700/70 bg-slate-900/80 shadow-2xl shadow-teal-950/30">
                <div className="p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
                        <CalendarClock className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-100">Destaques do Catálogo</p>
                        <p className="text-xs text-slate-400">Preços transparentes em Real</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Agenda aberta
                    </span>
                  </div>

                  <div className="space-y-3">
                    {services.slice(0, 4).map((svc) => (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => handleBookService(svc.id)}
                        className="w-full flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-left hover:border-teal-500/50 hover:bg-slate-800/50 transition-all group"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-100 group-hover:text-teal-300 transition-colors">
                            {svc.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {svc.category} · {svc.durationMin} min
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-teal-400">
                            {formatCurrency(svc.price)}
                          </span>
                          <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-teal-400 transition-colors" />
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 rounded-lg bg-slate-800/50 px-3.5 py-2.5 text-xs text-slate-300">
                    <ShieldCheck className="h-4 w-4 flex-shrink-0 text-teal-400" />
                    <span>Clique em qualquer serviço acima para iniciar sua marcação.</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-b border-slate-800/70 bg-slate-900/30 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            <FeatureStep
              step="01"
              icon={Scissors}
              title="Escolha o serviço"
              description="Compare duração, valores em R$ e categorias antes de reservar."
            />
            <FeatureStep
              step="02"
              icon={Users}
              title="Selecione o profissional"
              description="Veja avaliações reais e horários disponíveis de cada especialista."
            />
            <FeatureStep
              step="03"
              icon={CheckCircle2}
              title="Confirme sem conflitos"
              description="Horário reservado na hora com bloqueio automático contra sobreposições."
            />
          </div>
        </div>
      </section>

      {/* SERVICES CATALOG */}
      <section id="servicos" className="py-20 border-b border-slate-800/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                Catálogo Completo
              </span>
              <h2 className="mt-1.5 text-3xl font-bold text-white">Nossos Serviços</h2>
              <p className="mt-2 text-sm text-slate-400 max-w-xl">
                Atendimento especializado com duração planejada e preço transparente.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    selectedCategory === cat
                      ? 'bg-teal-600 text-white'
                      : 'border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((service) => (
              <Card
                key={service.id}
                className="flex flex-col justify-between bg-slate-900/60 hover:border-teal-500/40 transition-all"
              >
                <div className="p-6 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-md bg-teal-500/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-400">
                        {service.category}
                      </span>
                      <h3 className="mt-2 text-lg font-semibold text-slate-100">
                        {service.name}
                      </h3>
                    </div>
                    <span className="rounded-lg bg-teal-600/15 px-3 py-1.5 text-sm font-bold text-teal-300 whitespace-nowrap">
                      {formatCurrency(service.price)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 leading-relaxed">{service.description}</p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-800/80 px-6 py-4">
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                    Duração: {service.durationMin} min
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleBookService(service.id)}
                  >
                    Agendar
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* TEAM / PROFESSIONALS */}
      <section id="profissionais" className="py-20 border-b border-slate-800/70 bg-slate-900/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
              Especialistas
            </span>
            <h2 className="mt-1.5 text-3xl font-bold text-white">Conheça Nossa Equipe</h2>
            <p className="mt-2 text-sm text-slate-400 max-w-xl">
              Profissionais experientes e bem avaliados pelos nossos clientes.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {providers.map((provider) => {
              const provServices = services.filter((s) => provider.serviceIds.includes(s.id));
              return (
                <Card key={provider.id} className="flex flex-col justify-between bg-slate-900/70">
                  <div className="p-6 space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500/25 to-slate-800 text-lg font-bold text-teal-300 border border-teal-500/20">
                        {provider.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-slate-100">{provider.name}</h3>
                        <p className="text-sm text-teal-400">{provider.title}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span className="text-xs font-semibold text-slate-200">
                            {provider.rating}
                          </span>
                          <span className="text-xs text-slate-500">
                            ({provider.reviewCount} avaliações)
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-slate-400 leading-relaxed">{provider.bio}</p>

                    <div className="flex flex-wrap gap-1.5">
                      {provServices.map((svc) => (
                        <span
                          key={svc.id}
                          className="rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-0.5 text-[11px] text-slate-300"
                        >
                          {svc.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 px-6 py-4">
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => handleBookProvider(provider.id)}
                    >
                      Agendar com {provider.name.split(' ')[0]}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* INTERACTIVE BOOKING SECTION */}
      <section id="agendar" className="py-20 border-b border-slate-800/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
              Marcação Online
            </span>
            <h2 className="mt-1.5 flex items-center gap-2.5 text-3xl font-bold text-white">
              <CalendarCheck2 className="h-7 w-7 text-teal-400" />
              Faça sua Marcação
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Siga as 4 etapas abaixo para garantir seu horário com confirmação imediata.
            </p>
          </div>

          <BookingFlow />
        </div>
      </section>

      {/* MY APPOINTMENTS SECTION */}
      <section id="meus-agendamentos" className="py-20 border-b border-slate-800/70 bg-slate-900/20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
              Acompanhamento
            </span>
            <h2 className="mt-1.5 text-3xl font-bold text-white">Meus Agendamentos</h2>
            <p className="mt-2 text-sm text-slate-400">
              Consulte horários confirmados, filtre por status ou cancele quando precisar.
            </p>
          </div>

          <MyAppointments />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600/20 text-teal-400">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-100">AgendaPro — Gestão de Serviços</p>
              <p className="text-xs text-slate-500">
                Atendimento de Segunda a Sábado • 08h00 às 21h00
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <a href="#servicos" className="hover:text-teal-400 transition-colors">
              Serviços
            </a>
            <a href="#profissionais" className="hover:text-teal-400 transition-colors">
              Profissionais
            </a>
            <a href="#agendar" className="hover:text-teal-400 transition-colors">
              Agendar
            </a>
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-slate-300 hover:border-teal-500/40 hover:text-teal-400 transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              Acesso Administrativo
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureStep({
  step,
  icon: Icon,
  title,
  description,
}: {
  step: string;
  icon: typeof Scissors;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-slate-800/80 bg-slate-900/50 p-5">
      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-teal-600/15 text-teal-400 border border-teal-500/20">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-teal-400">
          Passo {step}
        </span>
        <h3 className="mt-0.5 text-base font-semibold text-slate-100">{title}</h3>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>
    </div>
  );
}
