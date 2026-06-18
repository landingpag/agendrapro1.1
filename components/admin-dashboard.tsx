"use client";

import {
  BadgeDollarSign,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  CreditCard,
  HelpCircle,
  Home,
  Maximize2,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UsersRound,
  WalletCards,
  X
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { FormEvent, ReactNode, useEffect, useState } from "react";
import { AgendaStore, createGoogleCalendarUrl, createWhatsAppUrl, formatDate, formatMoney, todayIso } from "@/lib/store";
import { AppointmentStatus, PaymentMethod } from "@/lib/types";
import { Badge, Button, Field, Input, Select, Stat, Textarea } from "@/components/ui";

const statuses: AppointmentStatus[] = ["pendiente", "confirmada", "atendida", "cancelada"];
const payments: PaymentMethod[] = ["Efectivo", "Tarjeta", "Transferencia"];
type CalendarSlot = { barberId: string; time: string };
type CalendarMode = "day" | "week";

export function AdminDashboard({ store }: { store: AgendaStore }) {
  const [tab, setTab] = useState("agenda");
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const todaysAppointments = store.appointments.filter((appointment) => appointment.date === todayIso());
  const todaySales = store.sales.filter((sale) => sale.createdAt.slice(0, 10) === todayIso());
  const totalToday = todaySales.reduce((sum, sale) => sum + sale.total, 0);
  const attended = todaysAppointments.filter((appointment) => appointment.status === "atendida").length;

  return (
    <section className="min-h-screen bg-[#f5f6f7] text-ink">
      <header className="sticky top-0 z-40 flex min-h-16 items-center justify-between gap-4 bg-[#17232b] px-4 text-white shadow-sm">
        <div className="flex items-center gap-5">
          <div className="grid size-8 place-items-center rounded-md bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500" />
          <nav className="hidden items-center gap-1 md:flex">
            {([
              ["agenda", CalendarDays, "Agenda"],
              ["pos", BadgeDollarSign, "Ventas"],
              ["clientes", WalletCards, "Clientes"],
              ["servicios", Scissors, "Productos"],
              ["barberos", UsersRound, "Administración"]
            ] as [string, LucideIcon, string][]).map(([id, Icon, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold transition ${
                  tab === id ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon size={17} />
                {label}
                {id !== "agenda" ? <ChevronDown size={15} className="opacity-70" /> : null}
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button
            className="grid size-10 place-items-center rounded-md bg-white/8 text-white/80 hover:bg-white/12"
            title="Buscar"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={21} />
          </button>
          <div className="hidden items-center gap-2 font-semibold sm:flex">
            <span className="grid size-8 place-items-center rounded-full border-2 border-purple-400 text-xs">5/6</span>
            <span>Reservas Online</span>
          </div>
          <button
            className="grid size-10 place-items-center rounded-md text-white/80 hover:bg-white/8"
            title="Configuración"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={21} />
          </button>
          <div className="grid size-10 place-items-center rounded-full bg-white font-semibold text-[#17232b]">GM</div>
        </div>
      </header>

      {tab === "agenda" ? (
        <AppointmentsModule store={store} onTabChange={setTab} />
      ) : (
        <div className="mx-auto max-w-7xl p-4 sm:p-6">
          <div className="grid gap-6 rounded-lg bg-coal p-5 text-white shadow-premium lg:grid-cols-[260px_1fr]">
            <aside className="space-y-5">
              <div>
                <p className="text-sm font-semibold uppercase text-gold">Panel administrativo</p>
                <h2 className="mt-2 text-2xl font-semibold">Operación diaria</h2>
              </div>
              <div className="grid gap-3">
                <Stat tone="dark" label="Citas de hoy" value={String(todaysAppointments.length)} />
                <Stat tone="dark" label="Atendidas" value={String(attended)} />
                <Stat tone="dark" label="Total del día" value={formatMoney(totalToday)} />
              </div>
              <Button variant="secondary" onClick={store.resetDemoData}>
                <RotateCcw size={17} />
                Reiniciar demo
              </Button>
            </aside>
            <main className="min-w-0 rounded-lg bg-smoke p-4 text-ink sm:p-5">
              {tab === "barberos" ? <BarbersModule store={store} /> : null}
              {tab === "servicios" ? <ServicesModule store={store} /> : null}
              {tab === "pos" ? <PosModule store={store} /> : null}
              {tab === "clientes" ? <ClientsModule store={store} /> : null}
            </main>
          </div>
        </div>
      )}
      {searchOpen ? <GlobalSearchModal store={store} onClose={() => setSearchOpen(false)} /> : null}
      {settingsOpen ? <AgendaSettingsModal store={store} onClose={() => setSettingsOpen(false)} /> : null}
    </section>
  );
}

function GlobalSearchModal({ store, onClose }: { store: AgendaStore; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const clientResults = normalizedQuery
    ? store.clients.filter((client) =>
        `${client.name} ${client.whatsapp}`.toLowerCase().includes(normalizedQuery)
      )
    : store.clients.slice(0, 6);
  const appointmentResults = normalizedQuery
    ? store.appointments.filter((appointment) => {
        const client = store.getClient(appointment.clientId);
        const service = store.getService(appointment.serviceId);
        const barber = store.getBarber(appointment.barberId);
        return `${client?.name ?? ""} ${client?.whatsapp ?? ""} ${service?.name ?? ""} ${barber?.name ?? ""} ${appointment.date} ${appointment.time} ${appointment.status}`.toLowerCase().includes(normalizedQuery);
      })
    : store.appointments.slice(0, 8);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 px-4 py-6">
      <div className="mx-auto flex max-h-[calc(100vh-48px)] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-premium">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 p-5">
          <div>
            <p className="text-sm font-semibold uppercase text-[#8547d7]">Búsqueda global</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">Clientes y citas</h2>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={onClose}>
            <X size={22} />
          </button>
        </div>
        <div className="border-b border-black/10 p-5">
          <Field label="Buscar">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nombre, WhatsApp, servicio, barbero, fecha o estado"
              autoFocus
            />
          </Field>
        </div>
        <div className="grid gap-5 overflow-y-auto p-5 lg:grid-cols-2">
          <section>
            <h3 className="font-semibold text-ink">Clientes</h3>
            <div className="mt-3 grid gap-2">
              {clientResults.map((client) => (
                <div key={client.id} className="rounded-md border border-black/10 p-3 text-sm">
                  <p className="font-semibold">{client.name}</p>
                  <p className="text-steel/60">{client.whatsapp}</p>
                  <p className="mt-1 text-xs text-steel/50">Visitas: {client.loyaltyVisits}</p>
                </div>
              ))}
              {!clientResults.length ? <p className="text-sm text-steel/60">No encontré clientes.</p> : null}
            </div>
          </section>
          <section>
            <h3 className="font-semibold text-ink">Citas</h3>
            <div className="mt-3 grid gap-2">
              {appointmentResults.map((appointment) => {
                const client = store.getClient(appointment.clientId);
                const service = store.getService(appointment.serviceId);
                const barber = store.getBarber(appointment.barberId);
                return (
                  <div key={appointment.id} className="rounded-md border border-black/10 p-3 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{client?.name}</p>
                        <p className="text-steel/60">{formatDate(appointment.date)} · {appointment.time}</p>
                        <p className="text-steel/60">{service?.name} · {barber?.name}</p>
                      </div>
                      <Badge className="bg-[#f0e7fb] text-[#6432a7]">{capitalize(appointment.status)}</Badge>
                    </div>
                  </div>
                );
              })}
              {!appointmentResults.length ? <p className="text-sm text-steel/60">No encontré citas.</p> : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function AgendaSettingsModal({ store, onClose }: { store: AgendaStore; onClose: () => void }) {
  const [branchName, setBranchName] = useState(store.settings.branchName);
  const [barberId, setBarberId] = useState(store.barbers[0]?.id ?? "");
  const selectedBarber = store.getBarber(barberId);
  const [startTime, setStartTime] = useState(selectedBarber?.startTime ?? "10:00");
  const [endTime, setEndTime] = useState(selectedBarber?.endTime ?? "20:00");

  function changeBarber(nextBarberId: string) {
    const nextBarber = store.getBarber(nextBarberId);
    setBarberId(nextBarberId);
    setStartTime(nextBarber?.startTime ?? "10:00");
    setEndTime(nextBarber?.endTime ?? "20:00");
  }

  function save(event: FormEvent) {
    event.preventDefault();
    store.updateSettings({ branchName: branchName.trim() || "Genuinos MID" });
    if (barberId) {
      store.updateBarber(barberId, { startTime, endTime });
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 px-4 py-6">
      <form onSubmit={save} className="mx-auto flex max-h-[calc(100vh-48px)] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-premium">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 p-5">
          <div>
            <p className="text-sm font-semibold uppercase text-[#8547d7]">Configuración</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">Sucursal y horarios</h2>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={onClose}>
            <X size={22} />
          </button>
        </div>
        <div className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nombre de sucursal">
              <Input value={branchName} onChange={(event) => setBranchName(event.target.value)} />
            </Field>
          </div>
          <Field label="Profesional">
            <Select value={barberId} onChange={(event) => changeBarber(event.target.value)}>
              {store.barbers.map((barber) => (
                <option key={barber.id} value={barber.id}>{barber.name}</option>
              ))}
            </Select>
          </Field>
          <div />
          <Field label="Hora de entrada">
            <Input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          </Field>
          <Field label="Hora de salida">
            <Input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
          </Field>
        </div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-black/10 p-5">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit">
            <Save size={18} />
            Guardar
          </Button>
        </div>
      </form>
    </div>
  );
}

function AppointmentsModule({ store, onTabChange }: { store: AgendaStore; onTabChange: (tab: string) => void }) {
  const [date, setDate] = useState(todayIso());
  const [status, setStatus] = useState<AppointmentStatus | "todas">("todas");
  const [barberFilter, setBarberFilter] = useState("equipo");
  const [calendarMode, setCalendarMode] = useState<CalendarMode>("day");
  const [selectedSlot, setSelectedSlot] = useState<CalendarSlot | null>(null);
  const [selectedSlotDate, setSelectedSlotDate] = useState(date);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [calendarZoom, setCalendarZoom] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [lastRefreshAt, setLastRefreshAt] = useState(new Date());
  const [refreshTick, setRefreshTick] = useState(0);
  const selectedBarber = barberFilter !== "equipo" ? store.getBarber(barberFilter) : null;
  const appointments = store.appointments
    .filter((appointment) => appointment.date === date)
    .filter((appointment) => status === "todas" || appointment.status === status)
    .filter((appointment) => barberFilter === "equipo" || appointment.barberId === barberFilter)
    .sort((a, b) => a.time.localeCompare(b.time));
  const weekAppointments = store.appointments
    .filter((appointment) => isDateInWeek(appointment.date, date))
    .filter((appointment) => status === "todas" || appointment.status === status)
    .filter((appointment) => selectedBarber ? appointment.barberId === selectedBarber.id : appointment.barberId === barberFilter)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  function selectSlot(slot: CalendarSlot, slotDate = date) {
    setSelectedSlot(slot);
    setSelectedSlotDate(slotDate);
  }

  function openBarberWeek(barberId: string) {
    setBarberFilter(barberId);
    setCalendarMode("week");
  }

  useEffect(() => {
    const interval = window.setInterval(() => setRefreshTick((value) => value + 1), 30000);
    return () => window.clearInterval(interval);
  }, []);

  function refreshAgenda() {
    store.refreshFromStorage();
    setLastRefreshAt(new Date());
    setRefreshTick((value) => value + 1);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void document.documentElement.requestFullscreen();
  }

  return (
    <div
      className="grid min-h-[calc(100vh-64px)] transition-[grid-template-columns] duration-200"
      style={{ gridTemplateColumns: filtersOpen ? "330px minmax(0, 1fr)" : "minmax(0, 1fr)" }}
    >
      {filtersOpen ? (
        <aside className="overflow-y-auto border-r border-black/10 bg-white p-5 opacity-100 shadow-sm transition-all duration-200">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="flex gap-3">
              <button
                type="button"
                className="grid size-12 place-items-center rounded-md border border-black/10 bg-[#f3f5f6] text-[#8547d7]"
                onClick={() => setCalendarMode("day")}
                title="Vista diaria"
              >
                <CalendarDays size={22} />
              </button>
              <button
                type="button"
                className="grid size-12 place-items-center rounded-md border border-black/10 bg-white text-[#8547d7]"
                onClick={() => setQuickSearchOpen(true)}
                title="Buscar horario"
              >
                <Clock3 size={23} />
              </button>
            </div>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-md border border-black/10 bg-white text-steel shadow-sm hover:bg-black/5"
              onClick={() => setFiltersOpen(false)}
              title="Cerrar filtros"
            >
              <ChevronLeft size={21} />
            </button>
          </div>
          <div className="space-y-5">
            <Field label="Sucursal">
              <Select value={store.settings.branchName} onChange={() => null}>
                <option>{store.settings.branchName}</option>
              </Select>
            </Field>
            <Field label="Profesional">
              <Select value={barberFilter} onChange={(event) => setBarberFilter(event.target.value)}>
                <option value="equipo">Todos</option>
                {store.barbers.map((barber) => (
                  <option key={barber.id} value={barber.id}>{barber.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={status} onChange={(event) => setStatus(event.target.value as AppointmentStatus | "todas")}>
                <option value="todas">Todas las citas</option>
                {statuses.map((item) => (
                  <option key={item} value={item}>{capitalize(item)}</option>
                ))}
              </Select>
            </Field>
            <button
              type="button"
              className="flex min-h-12 w-full items-center gap-3 rounded-md border border-black/10 bg-[#f2f4f5] px-4 text-left font-semibold text-steel hover:bg-[#eceff1]"
              onClick={() => setQuickSearchOpen(true)}
            >
              <Search size={20} />
              Búsqueda rápida de hora
            </button>
            <MiniMonthPicker date={date} onChange={setDate} />
          </div>
        </aside>
      ) : null}

      <main className="min-w-0 bg-[#f7f8f9]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 bg-[#f7f8f9] px-4 py-6 lg:px-7">
          <div className="flex items-center gap-4">
            {!filtersOpen ? (
              <button
                type="button"
                className="inline-flex min-h-12 items-center gap-2 rounded-md border border-black/15 bg-white px-4 font-semibold text-steel shadow-sm hover:bg-black/5"
                onClick={() => setFiltersOpen(true)}
              >
                <ChevronRight size={20} />
                Filtros
              </button>
            ) : null}
            <button
              className="min-h-12 rounded-md border border-black/15 bg-white px-6 text-lg font-semibold text-steel shadow-sm"
              onClick={() => setDate(todayIso())}
            >
              Hoy
            </button>
            <div className="flex items-center gap-1">
              <button className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={() => setDate(shiftDate(date, calendarMode === "week" ? -7 : -1))}>
                <ChevronLeft size={24} />
              </button>
              <button className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={() => setDate(shiftDate(date, calendarMode === "week" ? 7 : 1))}>
                <ChevronRight size={24} />
              </button>
            </div>
            <div>
              <h1 className="max-w-[420px] text-2xl font-bold leading-tight text-[#26343d]">
                {calendarMode === "week" && selectedBarber ? `${selectedBarber.name} · ${formatWeekRange(date)}` : formatLongDate(date)}
              </h1>
              <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-steel/60">
                <Home size={15} />
                {calendarMode === "week" && selectedBarber ? "Vista semanal del profesional" : store.settings.branchName}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <HelpCircle size={24} className="text-steel/70" />
            <p className="hidden text-sm italic text-steel/60 sm:block">Actualizado<br />{formatRefreshAge(lastRefreshAt, refreshTick)}</p>
            <div className="hidden h-12 w-px bg-black/15 sm:block" />
            <ToolbarIcon icon={<RefreshCw size={21} />} label="Actualizar" onClick={refreshAgenda} />
            <div className="flex min-h-12 items-center overflow-hidden rounded-md bg-white shadow-sm">
              <button
                type="button"
                className="grid size-12 place-items-center text-[#8547d7] hover:bg-[#f4effd] disabled:text-steel/30"
                onClick={() => setCalendarZoom((value) => Math.max(0.6, Number((value - 0.1).toFixed(1))))}
                disabled={calendarZoom <= 0.6}
                title="Alejar"
              >
                <Minus size={19} />
              </button>
              <span className="min-w-14 text-center text-sm font-bold text-steel">{Math.round(calendarZoom * 100)}%</span>
              <button
                type="button"
                className="grid size-12 place-items-center text-[#8547d7] hover:bg-[#f4effd] disabled:text-steel/30"
                onClick={() => setCalendarZoom((value) => Math.min(1.4, Number((value + 0.1).toFixed(1))))}
                disabled={calendarZoom >= 1.4}
                title="Acercar"
              >
                <Plus size={19} />
              </button>
            </div>
            <ToolbarIcon icon={<Maximize2 size={21} />} label="Expandir" onClick={toggleFullscreen} />
            <ToolbarIcon icon={<Printer size={21} />} label="Imprimir" onClick={() => window.print()} />
            {calendarMode === "week" ? (
              <button
                className="min-h-12 rounded-md border border-black/15 bg-white px-4 font-semibold text-steel shadow-sm hover:bg-black/5"
                onClick={() => {
                  setCalendarMode("day");
                  setBarberFilter("equipo");
                }}
              >
                Vista diaria
              </button>
            ) : null}
            <button
              className="inline-flex min-h-12 items-center gap-2 rounded-md border border-black/15 bg-white px-4 font-semibold text-steel shadow-sm hover:bg-black/5"
              onClick={() => setBlockModalOpen(true)}
            >
              <Clock3 size={18} />
              Bloquear
            </button>
            <div className="relative">
              <button
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[#8547d7] px-5 text-lg font-bold text-white shadow-sm hover:bg-[#753cc2]"
                onClick={() => setNewMenuOpen((value) => !value)}
              >
                Nuevo
                <ChevronDown size={20} />
              </button>
              {newMenuOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-52 overflow-hidden rounded-md border border-black/10 bg-white text-sm font-semibold text-steel shadow-premium">
                  <button
                    type="button"
                    className="flex min-h-11 w-full items-center gap-2 px-4 text-left hover:bg-black/5"
                    onClick={() => {
                      selectSlot({ barberId: selectedBarber?.id ?? store.barbers[0]?.id ?? "", time: "10:00" });
                      setNewMenuOpen(false);
                    }}
                  >
                    <CalendarPlus size={17} />
                    Cita
                  </button>
                  <button
                    type="button"
                    className="flex min-h-11 w-full items-center gap-2 px-4 text-left hover:bg-black/5"
                    onClick={() => {
                      setBlockModalOpen(true);
                      setNewMenuOpen(false);
                    }}
                  >
                    <Clock3 size={17} />
                    Bloqueo
                  </button>
                  <button
                    type="button"
                    className="flex min-h-11 w-full items-center gap-2 px-4 text-left hover:bg-black/5"
                    onClick={() => {
                      onTabChange("pos");
                      setNewMenuOpen(false);
                    }}
                  >
                    <BadgeDollarSign size={17} />
                    Venta rápida
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="px-4 py-5 lg:px-7">
          {calendarMode === "week" && selectedBarber ? (
            <CalendarWeekGrid
              store={store}
              appointments={weekAppointments}
              barberId={selectedBarber.id}
              anchorDate={date}
              zoom={calendarZoom}
              onSlotSelect={selectSlot}
              onAppointmentSelect={setSelectedAppointmentId}
            />
          ) : (
            <CalendarDayGrid
              store={store}
              appointments={appointments}
              date={date}
              barberFilter={barberFilter}
              zoom={calendarZoom}
              onSlotSelect={(slot) => selectSlot(slot)}
              onAppointmentSelect={setSelectedAppointmentId}
              onBarberWeekSelect={openBarberWeek}
            />
          )}
        </div>
      </main>

      {selectedSlot ? (
        <CalendarCreateModal
          store={store}
          date={selectedSlotDate}
          slot={selectedSlot}
          onClose={() => setSelectedSlot(null)}
        />
      ) : null}
      {selectedAppointmentId ? (
        <AppointmentDetailModal
          store={store}
          appointmentId={selectedAppointmentId}
          onClose={() => setSelectedAppointmentId(null)}
        />
      ) : null}
      {quickSearchOpen ? (
        <QuickSlotSearchModal
          store={store}
          initialDate={date}
          initialBarberId={barberFilter}
          onClose={() => setQuickSearchOpen(false)}
          onPick={(slot, slotDate) => {
            setDate(slotDate);
            selectSlot(slot, slotDate);
            setQuickSearchOpen(false);
          }}
        />
      ) : null}
      {blockModalOpen ? (
        <BlockTimeModal
          store={store}
          date={date}
          initialBarberId={selectedBarber?.id ?? store.barbers[0]?.id ?? ""}
          onClose={() => setBlockModalOpen(false)}
        />
      ) : null}
    </div>
  );
}

function CalendarDayGrid({
  store,
  appointments,
  date,
  barberFilter,
  zoom,
  onSlotSelect,
  onAppointmentSelect,
  onBarberWeekSelect
}: {
  store: AgendaStore;
  appointments: AgendaStore["appointments"];
  date: string;
  barberFilter: string;
  zoom: number;
  onSlotSelect: (slot: CalendarSlot) => void;
  onAppointmentSelect: (appointmentId: string) => void;
  onBarberWeekSelect: (barberId: string) => void;
}) {
  const visibleBarbers = store.barbers.filter((barber) => barberFilter === "equipo" || barber.id === barberFilter);
  const hourStart = 9;
  const hourEnd = 21;
  const hourHeight = Math.round(62 * zoom);
  const timeColumnWidth = Math.round(88 * zoom);
  const barberColumnWidth = Math.max(240, Math.round(360 * zoom));
  const totalMinutes = (hourEnd - hourStart) * 60;
  const hours = Array.from({ length: hourEnd - hourStart + 1 }, (_, index) => hourStart + index);
  const slots = Array.from({ length: (hourEnd - hourStart) * 2 }, (_, index) => hourStart * 60 + index * 30);

  return (
    <div className="overflow-hidden rounded-md border border-black/10 bg-white shadow-sm">
      <div className="overflow-x-auto premium-scroll">
        <div
          style={{
            minWidth: `${timeColumnWidth + Math.max(visibleBarbers.length, 1) * barberColumnWidth}px`,
            width: `${timeColumnWidth + Math.max(visibleBarbers.length, 1) * barberColumnWidth}px`
          }}
        >
          <div
            className="sticky top-0 z-20 grid border-b border-black/10 bg-[#f7f8f9]"
            style={{ gridTemplateColumns: `${timeColumnWidth}px repeat(${Math.max(visibleBarbers.length, 1)}, minmax(${barberColumnWidth}px, 1fr))` }}
          >
            <div className="grid place-items-center border-r border-black/10 bg-white px-3 py-4 text-[#8547d7]">
              <Clock3 size={21} />
            </div>
            {visibleBarbers.map((barber) => (
              <div key={barber.id} className="grid place-items-center border-r border-black/10 px-4 py-5 text-center last:border-r-0">
                <button
                  type="button"
                  className="grid size-12 place-items-center rounded-full bg-[#9aa1a6] text-lg font-bold text-white transition hover:bg-[#8547d7] hover:shadow-md"
                  onClick={() => onBarberWeekSelect(barber.id)}
                  title={`Ver semana de ${barber.name}`}
                >
                  {barber.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
                </button>
                <p className="mt-3 font-bold text-ink">{barber.name}</p>
              </div>
            ))}
          </div>
          <div
            className="grid"
            style={{
              gridTemplateColumns: `${timeColumnWidth}px repeat(${Math.max(visibleBarbers.length, 1)}, minmax(${barberColumnWidth}px, 1fr))`,
              height: `${totalMinutes / 60 * hourHeight}px`
            }}
          >
            <div className="relative border-r border-black/10 bg-white">
              {hours.slice(0, -1).map((hour) => (
                <div
                  key={hour}
                  className="absolute left-0 right-0 border-t border-black/10 px-3 pt-2 text-xs font-medium text-steel/50"
                  style={{ top: `${(hour - hourStart) * hourHeight}px` }}
                >
                  {String(hour).padStart(2, "0")}:00
                </div>
              ))}
            </div>
            {visibleBarbers.map((barber) => {
              const barberAppointments = appointments.filter((appointment) => appointment.barberId === barber.id);
              const unavailable = [
                { start: hourStart * 60, end: toMinutes(barber.startTime), label: `Profesional no disponible\n${barber.startTime}` },
                { start: toMinutes(barber.endTime), end: hourEnd * 60, label: `Profesional no disponible\n${barber.endTime}` }
              ].filter((item) => item.end > item.start);
              const manualBlocks = store.blocks
                .filter((block) => block.date === date && block.barberId === barber.id)
                .map((block) => ({
                  id: block.id,
                  start: toMinutes(block.startTime),
                  end: toMinutes(block.endTime),
                  label: block.reason
                }));
              const breakBlocks = barber.breaks.map((item, index) => ({
                id: `${barber.id}-break-${index}`,
                start: toMinutes(item.start),
                end: toMinutes(item.end),
                label: "Descanso"
              }));

              return (
                <div key={barber.id} className="relative border-r border-black/10 bg-white last:border-r-0">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className="absolute left-0 right-0 z-[1] border-t border-transparent hover:bg-[#8547d7]/5"
                      style={{
                        top: `${((slot - hourStart * 60) / 60) * hourHeight}px`,
                        height: `${hourHeight / 2}px`
                      }}
                      onClick={() => onSlotSelect({ barberId: barber.id, time: fromMinutes(slot) })}
                      title={`Agendar ${barber.name} ${fromMinutes(slot)}`}
                    />
                  ))}
                  {hours.slice(0, -1).map((hour) => (
                    <div
                      key={hour}
                      className="absolute left-0 right-0 z-0 border-t border-black/10"
                      style={{ top: `${(hour - hourStart) * hourHeight}px` }}
                    />
                  ))}
                  {unavailable.map((block) => (
                    <div
                      key={`${barber.id}-${block.start}`}
                      className="absolute left-1 right-1 z-[2] rounded-sm bg-[#e4e4e4] px-2 py-2 text-sm font-semibold leading-5 text-steel/75"
                      style={{
                        top: `${((block.start - hourStart * 60) / 60) * hourHeight + 1}px`,
                        height: `${((block.end - block.start) / 60) * hourHeight - 3}px`
                      }}
                    >
                      Profesional no disponible<br />
                      {fromMinutes(block.start)} - {fromMinutes(block.end)}
                    </div>
                  ))}
                  {[...breakBlocks, ...manualBlocks].map((block) => (
                    <div
                      key={block.id}
                      className="absolute left-1 right-1 z-[3] rounded-sm bg-[#d9dde0] px-2 py-2 text-sm font-semibold leading-5 text-steel/75"
                      style={{
                        top: `${((block.start - hourStart * 60) / 60) * hourHeight + 1}px`,
                        height: `${Math.max(((block.end - block.start) / 60) * hourHeight - 3, 32)}px`
                      }}
                    >
                      {block.label}<br />
                      {fromMinutes(block.start)} - {fromMinutes(block.end)}
                    </div>
                  ))}
                  {barberAppointments.map((appointment) => (
                    <CalendarAppointmentCard
                      key={appointment.id}
                      store={store}
                      appointmentId={appointment.id}
                      hourStart={hourStart}
                      hourHeight={hourHeight}
                      onOpen={onAppointmentSelect}
                    />
                  ))}
                </div>
              );
            })}
            {!visibleBarbers.length ? (
              <div className="grid place-items-center text-sm text-steel/60">
                No hay barberos para mostrar.
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function CalendarAppointmentCard({
  store,
  appointmentId,
  hourStart,
  hourHeight,
  onOpen
}: {
  store: AgendaStore;
  appointmentId: string;
  hourStart: number;
  hourHeight: number;
  onOpen: (appointmentId: string) => void;
}) {
  const appointment = store.appointments.find((item) => item.id === appointmentId);
  if (!appointment) return null;
  const client = store.getClient(appointment.clientId);
  const service = store.getService(appointment.serviceId);
  const barber = store.getBarber(appointment.barberId);
  if (!client || !service || !barber) return null;

  const top = ((toMinutes(appointment.time) - hourStart * 60) / 60) * hourHeight;
  const height = Math.max((service.duration / 60) * hourHeight - 8, 48);
  const statusClass = {
    pendiente: "border-amber-300 bg-amber-100 text-amber-950",
    confirmada: "border-sky-300 bg-sky-200 text-[#17313f]",
    atendida: "border-emerald-300 bg-emerald-100 text-emerald-950",
    cancelada: "border-red-300 bg-red-100 text-red-950"
  }[appointment.status];

  return (
    <div
      className={`absolute left-2 right-2 z-10 cursor-pointer overflow-hidden rounded-sm border-l-4 p-2 shadow-sm transition hover:shadow-md ${statusClass}`}
      style={{ top: `${Math.max(top + 4, 4)}px`, height: `${height}px` }}
      onClick={() => onOpen(appointment.id)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{appointment.time} · {client.name}</p>
          <p className="truncate text-xs opacity-75">{service.name} · {service.duration} min</p>
        </div>
        <Badge className="shrink-0 bg-white/70 text-[10px] text-steel">{capitalize(appointment.status)}</Badge>
      </div>
      <div className="mt-2 flex items-center gap-1">
        <Select
          value={appointment.status}
          onChange={(event) => store.updateAppointmentStatus(appointment.id, event.target.value as AppointmentStatus)}
          className="h-8 min-h-8 flex-1 px-2 text-xs"
          onClick={(event) => event.stopPropagation()}
        >
          {statuses.map((item) => (
            <option key={item} value={item}>{capitalize(item)}</option>
          ))}
        </Select>
        <a
          className="grid size-8 shrink-0 place-items-center rounded-md bg-blue-600 text-white hover:bg-blue-500"
          href={createGoogleCalendarUrl({
            clientName: client.name,
            phone: client.whatsapp,
            serviceName: service.name,
            barberName: barber.name,
            date: appointment.date,
            time: appointment.time,
            duration: service.duration,
            notes: appointment.notes
          })}
          target="_blank"
          title="Agendar en Google Calendar"
          onClick={(event) => event.stopPropagation()}
        >
          <CalendarPlus size={15} />
        </a>
        <a
          className="grid size-8 shrink-0 place-items-center rounded-md bg-green-600 text-white hover:bg-green-500"
          href={createWhatsAppUrl({
            name: client.name,
            whatsapp: client.whatsapp,
            date: appointment.date,
            time: appointment.time,
            barber: barber.name
          })}
          target="_blank"
          title="Enviar WhatsApp"
          onClick={(event) => event.stopPropagation()}
        >
          <MessageCircle size={15} />
        </a>
      </div>
      {appointment.notes ? <p className="mt-1 truncate text-xs opacity-70">{appointment.notes}</p> : null}
    </div>
  );
}

function CalendarWeekGrid({
  store,
  appointments,
  barberId,
  anchorDate,
  zoom,
  onSlotSelect,
  onAppointmentSelect
}: {
  store: AgendaStore;
  appointments: AgendaStore["appointments"];
  barberId: string;
  anchorDate: string;
  zoom: number;
  onSlotSelect: (slot: CalendarSlot, date: string) => void;
  onAppointmentSelect: (appointmentId: string) => void;
}) {
  const barber = store.getBarber(barberId);
  const weekDays = getWeekDays(anchorDate);
  const hourStart = 9;
  const hourEnd = 21;
  const hourHeight = Math.round(62 * zoom);
  const timeColumnWidth = Math.max(58, Math.round(88 * zoom));
  const dayColumnWidth = Math.max(108, Math.round(154 * zoom));
  const totalMinutes = (hourEnd - hourStart) * 60;
  const hours = Array.from({ length: hourEnd - hourStart + 1 }, (_, index) => hourStart + index);
  const slots = Array.from({ length: (hourEnd - hourStart) * 2 }, (_, index) => hourStart * 60 + index * 30);

  if (!barber) {
    return (
      <div className="rounded-md border border-black/10 bg-white p-8 text-center text-sm text-steel/60">
        Selecciona un profesional para ver su semana.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-md border border-black/10 bg-white shadow-sm">
      <div className="overflow-x-auto premium-scroll">
        <div style={{ minWidth: `${timeColumnWidth + 7 * dayColumnWidth}px` }}>
          <div
            className="sticky top-0 z-20 grid border-b border-black/10 bg-[#f7f8f9]"
            style={{ gridTemplateColumns: `${timeColumnWidth}px repeat(7, minmax(${dayColumnWidth}px, 1fr))` }}
          >
            <div className="grid place-items-center border-r border-black/10 bg-white px-3 py-4 text-[#8547d7]">
              <Clock3 size={21} />
            </div>
            {weekDays.map((day) => {
              const active = day.date === anchorDate;
              return (
                <div key={day.date} className="border-r border-black/10 px-3 py-4 text-center last:border-r-0">
                  <p className="text-xs font-bold uppercase text-steel/55">{day.weekday}</p>
                  <p className={`mx-auto mt-1 grid size-10 place-items-center rounded-full text-lg font-bold ${active ? "bg-[#8547d7] text-white" : "text-ink"}`}>
                    {day.day}
                  </p>
                </div>
              );
            })}
          </div>
          <div
            className="grid"
            style={{
              gridTemplateColumns: `${timeColumnWidth}px repeat(7, minmax(${dayColumnWidth}px, 1fr))`,
              height: `${totalMinutes / 60 * hourHeight}px`
            }}
          >
            <div className="relative border-r border-black/10 bg-white">
              {hours.slice(0, -1).map((hour) => (
                <div
                  key={hour}
                  className="absolute left-0 right-0 border-t border-black/10 px-3 pt-2 text-xs font-medium text-steel/50"
                  style={{ top: `${(hour - hourStart) * hourHeight}px` }}
                >
                  {String(hour).padStart(2, "0")}:00
                </div>
              ))}
            </div>
            {weekDays.map((day) => {
              const dayAppointments = appointments.filter((appointment) => appointment.date === day.date);
              const unavailable = [
                { start: hourStart * 60, end: toMinutes(barber.startTime) },
                { start: toMinutes(barber.endTime), end: hourEnd * 60 }
              ].filter((item) => item.end > item.start);
              const manualBlocks = store.blocks
                .filter((block) => block.date === day.date && block.barberId === barber.id)
                .map((block) => ({
                  id: block.id,
                  start: toMinutes(block.startTime),
                  end: toMinutes(block.endTime),
                  label: block.reason
                }));
              const breakBlocks = barber.breaks.map((item, index) => ({
                id: `${day.date}-${barber.id}-break-${index}`,
                start: toMinutes(item.start),
                end: toMinutes(item.end),
                label: "Descanso"
              }));

              return (
                <div key={day.date} className="relative border-r border-black/10 bg-white last:border-r-0">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className="absolute left-0 right-0 z-[1] border-t border-transparent hover:bg-[#8547d7]/5"
                      style={{
                        top: `${((slot - hourStart * 60) / 60) * hourHeight}px`,
                        height: `${hourHeight / 2}px`
                      }}
                      onClick={() => onSlotSelect({ barberId, time: fromMinutes(slot) }, day.date)}
                      title={`Agendar ${barber.name} ${day.date} ${fromMinutes(slot)}`}
                    />
                  ))}
                  {hours.slice(0, -1).map((hour) => (
                    <div
                      key={hour}
                      className="absolute left-0 right-0 z-0 border-t border-black/10"
                      style={{ top: `${(hour - hourStart) * hourHeight}px` }}
                    />
                  ))}
                  {unavailable.map((block) => (
                    <div
                      key={`${day.date}-${block.start}`}
                      className="absolute left-1 right-1 z-[2] rounded-sm bg-[#e4e4e4] px-2 py-2 text-xs font-semibold leading-4 text-steel/70"
                      style={{
                        top: `${((block.start - hourStart * 60) / 60) * hourHeight + 1}px`,
                        height: `${((block.end - block.start) / 60) * hourHeight - 3}px`
                      }}
                    >
                      No disponible<br />
                      {fromMinutes(block.start)} - {fromMinutes(block.end)}
                    </div>
                  ))}
                  {[...breakBlocks, ...manualBlocks].map((block) => (
                    <div
                      key={block.id}
                      className="absolute left-1 right-1 z-[3] rounded-sm bg-[#d9dde0] px-2 py-2 text-xs font-semibold leading-4 text-steel/70"
                      style={{
                        top: `${((block.start - hourStart * 60) / 60) * hourHeight + 1}px`,
                        height: `${Math.max(((block.end - block.start) / 60) * hourHeight - 3, 32)}px`
                      }}
                    >
                      {block.label}<br />
                      {fromMinutes(block.start)} - {fromMinutes(block.end)}
                    </div>
                  ))}
                  {dayAppointments.map((appointment) => (
                    <CalendarAppointmentCard
                      key={appointment.id}
                      store={store}
                      appointmentId={appointment.id}
                      hourStart={hourStart}
                      hourHeight={hourHeight}
                      onOpen={onAppointmentSelect}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function CalendarCreateModal({
  store,
  date,
  slot,
  onClose
}: {
  store: AgendaStore;
  date: string;
  slot: CalendarSlot;
  onClose: () => void;
}) {
  const activeServices = store.services.filter((service) => service.active);
  const [serviceId, setServiceId] = useState(activeServices[0]?.id ?? "");
  const [barberId, setBarberId] = useState(slot.barberId);
  const [time, setTime] = useState(slot.time);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<AppointmentStatus>("confirmada");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!serviceId || !barberId || !time || !name || !whatsapp) return;
    store.createAppointment({ serviceId, barberId, date, time, name, whatsapp, notes, status });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 px-4 py-6">
      <form onSubmit={submit} className="mx-auto flex max-h-[calc(100vh-48px)] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-premium">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 p-5">
          <div>
            <p className="text-sm font-semibold uppercase text-[#8547d7]">Nueva cita</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">{formatLongDate(date)}</h2>
            <p className="text-sm text-steel/60">{time} · Genuinos MID</p>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={onClose}>
            <X size={22} />
          </button>
        </div>
        <div className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          <Field label="Cliente">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre del cliente" autoFocus />
          </Field>
          <Field label="Teléfono / WhatsApp">
            <Input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="9991234567" />
          </Field>
          <Field label="Servicio">
            <Select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
              {activeServices.map((service) => (
                <option key={service.id} value={service.id}>{service.name} · {service.duration} min</option>
              ))}
            </Select>
          </Field>
          <Field label="Profesional">
            <Select value={barberId} onChange={(event) => setBarberId(event.target.value)}>
              {store.barbers.map((barber) => (
                <option key={barber.id} value={barber.id}>{barber.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Hora">
            <Input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
          </Field>
          <Field label="Estado">
            <Select value={status} onChange={(event) => setStatus(event.target.value as AppointmentStatus)}>
              {statuses.map((item) => (
                <option key={item} value={item}>{capitalize(item)}</option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Notas">
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Detalles del corte, retrasos o preferencias" />
            </Field>
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-black/10 p-5">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit">
            <CalendarPlus size={18} />
            Agendar cita
          </Button>
        </div>
      </form>
    </div>
  );
}

function AppointmentDetailModal({
  store,
  appointmentId,
  onClose
}: {
  store: AgendaStore;
  appointmentId: string;
  onClose: () => void;
}) {
  const appointment = store.appointments.find((item) => item.id === appointmentId);
  const client = appointment ? store.getClient(appointment.clientId) : null;
  const initialService = appointment ? store.getService(appointment.serviceId) : null;
  const initialBarber = appointment ? store.getBarber(appointment.barberId) : null;
  const [clientName, setClientName] = useState(client?.name ?? "");
  const [whatsapp, setWhatsapp] = useState(client?.whatsapp ?? "");
  const [serviceId, setServiceId] = useState(appointment?.serviceId ?? "");
  const [barberId, setBarberId] = useState(appointment?.barberId ?? "");
  const [date, setDate] = useState(appointment?.date ?? todayIso());
  const [time, setTime] = useState(appointment?.time ?? "10:00");
  const [notes, setNotes] = useState(appointment?.notes ?? "");
  const [status, setStatus] = useState<AppointmentStatus>(appointment?.status ?? "pendiente");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Efectivo");

  if (!appointment || !client || !initialService || !initialBarber) return null;

  const service = store.getService(serviceId) ?? initialService;
  const barber = store.getBarber(barberId) ?? initialBarber;
  const paid = Boolean(appointment.sentToPos);
  const clientId = client.id;
  const appointmentIdValue = appointment.id;

  function save() {
    store.updateClient(clientId, {
      name: clientName,
      whatsapp: whatsapp.replace(/\D/g, "")
    });
    store.editAppointment(appointmentIdValue, {
      serviceId,
      barberId,
      date,
      time,
      notes,
      status
    });
    onClose();
  }

  function confirmPayment() {
    store.updateClient(clientId, {
      name: clientName,
      whatsapp: whatsapp.replace(/\D/g, "")
    });
    store.editAppointment(appointmentIdValue, {
      serviceId,
      barberId,
      date,
      time,
      notes,
      status: "atendida"
    });
    if (!paid) {
      store.createSale({
        appointmentId: appointmentIdValue,
        clientId,
        serviceId,
        barberId,
        paymentMethod
      });
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 px-4 py-6">
      <div className="mx-auto flex max-h-[calc(100vh-48px)] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-premium">
        <div className="shrink-0 flex items-start justify-between gap-4 border-b border-black/10 p-5">
          <div>
            <p className="text-sm font-semibold uppercase text-[#8547d7]">Información de la cita</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">{client.name}</h2>
            <p className="text-sm text-steel/60">
              {formatLongDate(appointment.date)} · {appointment.time} · {barber.name}
            </p>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-5 lg:grid-cols-[1fr_260px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cliente">
              <Input value={clientName} onChange={(event) => setClientName(event.target.value)} />
            </Field>
            <Field label="WhatsApp">
              <Input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} />
            </Field>
            <Field label="Servicio">
              <Select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
                {store.services.map((item) => (
                  <option key={item.id} value={item.id}>{item.name} · {formatMoney(item.price)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Profesional">
              <Select value={barberId} onChange={(event) => setBarberId(event.target.value)}>
                {store.barbers.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Fecha">
              <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
            <Field label="Hora">
              <Input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
            </Field>
            <Field label="Estado">
              <Select value={status} onChange={(event) => setStatus(event.target.value as AppointmentStatus)}>
                {statuses.map((item) => (
                  <option key={item} value={item}>{capitalize(item)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Método de pago">
              <Select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
                {payments.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notas">
                <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
              </Field>
            </div>
          </div>

          <aside className="rounded-lg border border-black/10 bg-[#f7f8f9] p-4">
            <p className="text-sm font-semibold uppercase text-steel/60">Resumen</p>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-steel/60">Servicio</span>
                <strong className="text-right">{service.name}</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-steel/60">Duración</span>
                <strong>{service.duration} min</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-steel/60">Total</span>
                <strong>{formatMoney(service.price)}</strong>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-steel/60">Pago</span>
                <Badge className={paid ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}>
                  {paid ? "Confirmado" : "Pendiente"}
                </Badge>
              </div>
            </div>
            <div className="mt-5 grid gap-2">
              <a
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-green-600 px-4 text-sm font-semibold text-white hover:bg-green-500"
                href={createWhatsAppUrl({
                  name: clientName,
                  whatsapp,
                  date,
                  time,
                  barber: barber.name
                })}
                target="_blank"
              >
                <MessageCircle size={18} />
                WhatsApp
              </a>
              <a
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500"
                href={createGoogleCalendarUrl({
                  clientName,
                  phone: whatsapp,
                  serviceName: service.name,
                  barberName: barber.name,
                  date,
                  time,
                  duration: service.duration,
                  notes
                })}
                target="_blank"
              >
                <CalendarPlus size={18} />
                Google Calendar
              </a>
              <Button type="button" onClick={confirmPayment} disabled={paid}>
                <CreditCard size={18} />
                {paid ? "Pago confirmado" : "Confirmar pago"}
              </Button>
              <Button type="button" variant="danger" onClick={() => { store.cancelAppointment(appointmentIdValue); onClose(); }}>
                Cancelar cita
              </Button>
            </div>
          </aside>
        </div>

        <div className="shrink-0 flex flex-wrap justify-end gap-3 border-t border-black/10 p-5">
          <Button type="button" variant="ghost" onClick={onClose}>Cerrar</Button>
          <Button type="button" onClick={save}>
            <Save size={18} />
            Guardar cambios
          </Button>
        </div>
      </div>
    </div>
  );
}

function QuickSlotSearchModal({
  store,
  initialDate,
  initialBarberId,
  onClose,
  onPick
}: {
  store: AgendaStore;
  initialDate: string;
  initialBarberId: string;
  onClose: () => void;
  onPick: (slot: CalendarSlot, date: string) => void;
}) {
  const activeServices = store.services.filter((service) => service.active);
  const [serviceId, setServiceId] = useState(activeServices[0]?.id ?? "");
  const [date, setDate] = useState(initialDate);
  const [barberId, setBarberId] = useState(initialBarberId);
  const selectedService = store.getService(serviceId);
  const compatibleBarbers = store.barbers.filter((barber) => {
    const matchesBarber = barberId === "equipo" || barber.id === barberId;
    return barber.active && matchesBarber && barber.serviceIds.includes(serviceId);
  });
  const results = compatibleBarbers.map((barber) => ({
    barber,
    slots: store.availableSlots(date, barber.id, serviceId)
  }));
  const totalSlots = results.reduce((sum, item) => sum + item.slots.length, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 px-4 py-6">
      <div className="mx-auto flex max-h-[calc(100vh-48px)] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-premium">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 p-5">
          <div>
            <p className="text-sm font-semibold uppercase text-[#8547d7]">Búsqueda rápida</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">Horarios disponibles</h2>
            <p className="text-sm text-steel/60">
              {selectedService ? `${selectedService.name} · ${selectedService.duration} min` : "Selecciona un servicio"}
            </p>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        <div className="grid gap-4 border-b border-black/10 bg-[#f7f8f9] p-5 sm:grid-cols-3">
          <Field label="Servicio">
            <Select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
              {activeServices.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} · {service.duration} min
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Profesional">
            <Select value={barberId} onChange={(event) => setBarberId(event.target.value)}>
              <option value="equipo">Todos</option>
              {store.barbers.map((barber) => (
                <option key={barber.id} value={barber.id}>{barber.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Fecha">
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-steel">
              {formatLongDate(date)}
            </p>
            <Badge className={totalSlots ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}>
              {totalSlots ? `${totalSlots} horarios libres` : "Sin horarios libres"}
            </Badge>
          </div>

          <div className="grid gap-4">
            {results.map(({ barber, slots }) => (
              <div key={barber.id} className="rounded-lg border border-black/10 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-ink">{barber.name}</h3>
                    <p className="text-sm text-steel/60">{barber.startTime} - {barber.endTime}</p>
                  </div>
                  <Badge className={slots.length ? "bg-sky-100 text-sky-800" : "bg-zinc-100 text-zinc-600"}>
                    {slots.length ? `${slots.length} libres` : "Sin espacio"}
                  </Badge>
                </div>
                {slots.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {slots.map((slot) => (
                      <button
                        key={`${barber.id}-${slot}`}
                        type="button"
                        className="min-h-10 rounded-md border border-[#8547d7]/25 bg-[#8547d7]/8 px-3 text-sm font-semibold text-[#6432a7] hover:bg-[#8547d7] hover:text-white"
                        onClick={() => onPick({ barberId: barber.id, time: slot }, date)}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-steel/60">No hay horarios disponibles para este servicio en esta fecha.</p>
                )}
              </div>
            ))}
            {!results.length ? (
              <div className="rounded-lg border border-dashed border-black/15 bg-[#f7f8f9] p-6 text-center text-sm text-steel/60">
                Ningún profesional activo ofrece este servicio con los filtros actuales.
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function BlockTimeModal({
  store,
  date,
  initialBarberId,
  onClose
}: {
  store: AgendaStore;
  date: string;
  initialBarberId: string;
  onClose: () => void;
}) {
  const [barberId, setBarberId] = useState(initialBarberId);
  const [blockDate, setBlockDate] = useState(date);
  const [startTime, setStartTime] = useState("13:00");
  const [endTime, setEndTime] = useState("14:00");
  const [reason, setReason] = useState("Bloqueo manual");
  const dayBlocks = store.blocks
    .filter((block) => block.date === blockDate)
    .sort((a, b) => `${a.startTime}-${a.endTime}`.localeCompare(`${b.startTime}-${b.endTime}`));

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!barberId || !blockDate || !startTime || !endTime || startTime >= endTime) return;
    store.addBlock({
      barberId,
      date: blockDate,
      startTime,
      endTime,
      reason: reason.trim() || "Bloqueo manual"
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/45 px-4 py-6">
      <form onSubmit={submit} className="mx-auto flex max-h-[calc(100vh-48px)] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-premium">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 p-5">
          <div>
            <p className="text-sm font-semibold uppercase text-[#8547d7]">Bloqueo manual</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">Cerrar un horario</h2>
            <p className="text-sm text-steel/60">Bloquea comidas, permisos, mantenimiento o ausencias.</p>
          </div>
          <button type="button" className="grid size-10 place-items-center rounded-md hover:bg-black/5" onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        <div className="grid gap-5 overflow-y-auto p-5 lg:grid-cols-[1fr_300px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Profesional">
              <Select value={barberId} onChange={(event) => setBarberId(event.target.value)}>
                {store.barbers.map((barber) => (
                  <option key={barber.id} value={barber.id}>{barber.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Fecha">
              <Input type="date" value={blockDate} onChange={(event) => setBlockDate(event.target.value)} />
            </Field>
            <Field label="Inicio">
              <Input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
            </Field>
            <Field label="Fin">
              <Input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Motivo">
                <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Comida, permiso, evento privado" />
              </Field>
            </div>
          </div>

          <aside className="rounded-lg border border-black/10 bg-[#f7f8f9] p-4">
            <h3 className="font-semibold text-ink">Bloqueos del día</h3>
            <div className="mt-4 grid gap-2">
              {dayBlocks.map((block) => (
                <div key={block.id} className="rounded-md bg-white p-3 text-sm shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{store.getBarber(block.barberId)?.name}</p>
                      <p className="text-steel/60">{block.startTime} - {block.endTime}</p>
                      <p className="mt-1 text-steel/70">{block.reason}</p>
                    </div>
                    <button
                      type="button"
                      className="grid size-8 shrink-0 place-items-center rounded-md text-red-600 hover:bg-red-50"
                      onClick={() => store.deleteBlock(block.id)}
                      title="Eliminar bloqueo"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {!dayBlocks.length ? (
                <p className="rounded-md border border-dashed border-black/15 p-4 text-sm text-steel/60">
                  No hay bloqueos para esta fecha.
                </p>
              ) : null}
            </div>
          </aside>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-black/10 p-5">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit">
            <Clock3 size={18} />
            Guardar bloqueo
          </Button>
        </div>
      </form>
    </div>
  );
}

function MiniMonthPicker({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const selected = new Date(`${date}T12:00:00`);
  const year = selected.getFullYear();
  const month = selected.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - startOffset + 1;
    return day >= 1 && day <= daysInMonth ? day : null;
  });

  return (
    <div className="border-t border-black/10 pt-5">
      <div className="mb-4 flex items-center justify-between">
        <button type="button" className="grid size-8 place-items-center rounded-md hover:bg-black/5" onClick={() => onChange(shiftMonth(date, -1))}>
          <ChevronLeft size={20} />
        </button>
        <div className="flex items-center gap-8 text-lg font-bold text-[#26343d]">
          <span>{monthName(month)}</span>
          <span>{year}</span>
        </div>
        <button type="button" className="grid size-8 place-items-center rounded-md hover:bg-black/5" onClick={() => onChange(shiftMonth(date, 1))}>
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-2 text-center text-sm">
        {["Lun", "Mar", "Mie", "Jue", "Vie", "Sab", "Dom"].map((day) => (
          <span key={day} className="font-bold text-steel/65">{day}</span>
        ))}
        {cells.map((day, index) => {
          const value = day ? toDateValue(year, month, day) : "";
          const active = value === date;
          return (
            <button
              key={`${day}-${index}`}
              type="button"
              disabled={!day}
              onClick={() => day && onChange(value)}
              className={`mx-auto grid size-8 place-items-center rounded-full text-sm font-semibold ${
                active ? "bg-[#26343d] text-white" : "text-steel/70 hover:bg-black/5 disabled:text-steel/20"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToolbarIcon({ icon, label, onClick }: { icon: ReactNode; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      className="grid size-12 place-items-center rounded-md bg-white text-[#8547d7] shadow-sm hover:bg-[#f4effd]"
      title={label}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}

function ManualAppointment({ store, date }: { store: AgendaStore; date: string }) {
  const activeServices = store.services.filter((service) => service.active);
  const [serviceId, setServiceId] = useState(activeServices[0]?.id ?? "");
  const [barberId, setBarberId] = useState(store.barbers[0]?.id ?? "");
  const [time, setTime] = useState("10:00");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!serviceId || !barberId || !name || !whatsapp) return;
    store.createAppointment({ serviceId, barberId, date, time, name, whatsapp, status: "confirmada" });
    setName("");
    setWhatsapp("");
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-lg bg-white p-4 shadow-sm xl:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]">
      <Field label="Cliente">
        <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre" />
      </Field>
      <Field label="WhatsApp">
        <Input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="9991234567" />
      </Field>
      <Field label="Servicio">
        <Select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
          {activeServices.map((service) => (
            <option key={service.id} value={service.id}>{service.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Barbero">
        <Select value={barberId} onChange={(event) => setBarberId(event.target.value)}>
          {store.barbers.map((barber) => (
            <option key={barber.id} value={barber.id}>{barber.name}</option>
          ))}
        </Select>
      </Field>
      <Field label="Hora">
        <Input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
      </Field>
      <div className="flex items-end">
        <Button type="submit" className="w-full">
          <CalendarPlus size={17} />
          Agendar
        </Button>
      </div>
    </form>
  );
}

function AppointmentRow({ store, appointmentId }: { store: AgendaStore; appointmentId: string }) {
  const appointment = store.appointments.find((item) => item.id === appointmentId);
  if (!appointment) return null;
  const client = store.getClient(appointment.clientId);
  const service = store.getService(appointment.serviceId);
  const barber = store.getBarber(appointment.barberId);
  if (!client || !service || !barber) return null;

  return (
    <div className="grid grid-cols-[88px_1.2fr_1fr_1fr_155px_226px] items-center gap-3 rounded-lg bg-white p-3 shadow-sm">
      <div>
        <p className="text-lg font-semibold">{appointment.time}</p>
        <p className="text-xs text-steel/60">{formatDate(appointment.date)}</p>
      </div>
      <div>
        <p className="font-semibold">{client.name}</p>
        <p className="text-xs text-steel/60">{client.whatsapp}</p>
      </div>
      <div>
        <p className="font-medium">{service.name}</p>
        <p className="text-xs text-steel/60">
          {formatMoney(service.price)}
          {appointment.notes ? ` · ${appointment.notes}` : ""}
        </p>
      </div>
      <p className="font-medium">{barber.name}</p>
      <Select
        value={appointment.status}
        onChange={(event) => store.updateAppointmentStatus(appointment.id, event.target.value as AppointmentStatus)}
      >
        {statuses.map((item) => (
          <option key={item} value={item}>{capitalize(item)}</option>
        ))}
      </Select>
      <div className="flex gap-2">
        <a
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-500"
          href={createGoogleCalendarUrl({
            clientName: client.name,
            phone: client.whatsapp,
            serviceName: service.name,
            barberName: barber.name,
            date: appointment.date,
            time: appointment.time,
            duration: service.duration,
            notes: appointment.notes
          })}
          target="_blank"
          title="Agendar en Google Calendar"
        >
          <CalendarPlus size={17} />
        </a>
        <a
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-green-600 px-3 text-sm font-semibold text-white hover:bg-green-500"
          href={createWhatsAppUrl({
            name: client.name,
            whatsapp: client.whatsapp,
            date: appointment.date,
            time: appointment.time,
            barber: barber.name
          })}
          target="_blank"
        >
          <MessageCircle size={17} />
        </a>
        <Button
          type="button"
          disabled={appointment.status === "cancelada"}
          onClick={() => store.cancelAppointment(appointment.id)}
          variant="danger"
          className="px-3"
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}

function BarbersModule({ store }: { store: AgendaStore }) {
  const [name, setName] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("20:00");
  const [commissionRate, setCommissionRate] = useState("40");
  const [baseSalary, setBaseSalary] = useState("8000");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name) return;
    store.addBarber({
      name,
      photo: "",
      serviceIds: store.services.map((service) => service.id),
      workDays: [1, 2, 3, 4, 5, 6],
      startTime,
      endTime,
      breaks: [{ start: "14:00", end: "15:00" }],
      commissionRate: Number(commissionRate),
      baseSalary: Number(baseSalary),
      active: true
    });
    setName("");
  }

  return (
    <div className="space-y-5">
      <Header icon={<UsersRound />} title="Barberos" subtitle="Agenda separada, servicios, descansos y estado por profesional." />
      <form onSubmit={submit} className="grid gap-3 rounded-lg bg-white p-4 shadow-sm lg:grid-cols-[1fr_130px_130px_130px_150px_auto]">
        <Field label="Nombre">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nuevo barbero" />
        </Field>
        <Field label="Entrada">
          <Input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
        </Field>
        <Field label="Salida">
          <Input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
        </Field>
        <Field label="Comisión %">
          <Input type="number" min="0" max="100" value={commissionRate} onChange={(event) => setCommissionRate(event.target.value)} />
        </Field>
        <Field label="Sueldo mensual">
          <Input type="number" min="0" value={baseSalary} onChange={(event) => setBaseSalary(event.target.value)} />
        </Field>
        <div className="flex items-end">
          <Button type="submit" className="w-full"><Plus size={17} />Agregar</Button>
        </div>
      </form>
      <div className="grid gap-3 lg:grid-cols-3">
        {store.barbers.map((barber) => (
          <BarberCard key={barber.id} store={store} barberId={barber.id} />
        ))}
      </div>
    </div>
  );
}

function BarberCard({ store, barberId }: { store: AgendaStore; barberId: string }) {
  const barber = store.getBarber(barberId);
  const [name, setName] = useState(barber?.name ?? "");
  const [startTime, setStartTime] = useState(barber?.startTime ?? "10:00");
  const [endTime, setEndTime] = useState(barber?.endTime ?? "20:00");
  const [commissionRate, setCommissionRate] = useState(String(barber?.commissionRate ?? 40));
  const [baseSalary, setBaseSalary] = useState(String(barber?.baseSalary ?? 0));
  if (!barber) return null;

  function save() {
    store.updateBarber(barberId, {
      name,
      startTime,
      endTime,
      commissionRate: Number(commissionRate),
      baseSalary: Number(baseSalary)
    });
  }

  return (
    <div className="rounded-lg bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <Badge className={barber.active ? "bg-green-100 text-green-800" : "bg-zinc-200 text-zinc-700"}>
          {barber.active ? "Activo" : "Inactivo"}
        </Badge>
      </div>
      <div className="mt-4 grid gap-3">
        <Field label="Nombre">
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Entrada">
            <Input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          </Field>
          <Field label="Salida">
            <Input type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Comisión %">
            <Input type="number" min="0" max="100" value={commissionRate} onChange={(event) => setCommissionRate(event.target.value)} />
          </Field>
          <Field label="Sueldo mensual">
            <Input type="number" min="0" value={baseSalary} onChange={(event) => setBaseSalary(event.target.value)} />
          </Field>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {barber.serviceIds.map((serviceId) => (
          <Badge key={serviceId} className="bg-gold-soft text-ink">{store.getService(serviceId)?.name}</Badge>
        ))}
      </div>
      <p className="mt-4 text-sm text-steel/70">
        Descanso: {barber.breaks.map((item) => `${item.start}-${item.end}`).join(", ")}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" onClick={save} className="px-3">
          <Save size={16} />
          Guardar
        </Button>
        <Button type="button" variant="ghost" onClick={() => store.toggleBarber(barberId)} className="px-3">
          Estado
        </Button>
        <Button type="button" variant="danger" onClick={() => store.deleteBarber(barberId)} className="px-3">
          <Trash2 size={16} />
        </Button>
      </div>
    </div>
  );
}

function ServicesModule({ store }: { store: AgendaStore }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("300");
  const [duration, setDuration] = useState("45");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name) return;
    store.addService({ name, price: Number(price), duration: Number(duration), active: true });
    setName("");
  }

  return (
    <div className="space-y-5">
      <Header icon={<Scissors />} title="Servicios" subtitle="Catálogo activo para reservas, agenda y cobro." />
      <form onSubmit={submit} className="grid gap-3 rounded-lg bg-white p-4 shadow-sm sm:grid-cols-[1fr_140px_140px_auto]">
        <Field label="Nombre">
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Servicio nuevo" />
        </Field>
        <Field label="Precio">
          <Input type="number" value={price} onChange={(event) => setPrice(event.target.value)} />
        </Field>
        <Field label="Duración">
          <Input type="number" value={duration} onChange={(event) => setDuration(event.target.value)} />
        </Field>
        <div className="flex items-end">
          <Button type="submit" className="w-full"><Plus size={17} />Agregar</Button>
        </div>
      </form>
      <div className="grid gap-3 md:grid-cols-2">
        {store.services.map((service) => (
          <ServiceCard key={service.id} store={store} serviceId={service.id} />
        ))}
      </div>
    </div>
  );
}

function ServiceCard({ store, serviceId }: { store: AgendaStore; serviceId: string }) {
  const service = store.getService(serviceId);
  const [name, setName] = useState(service?.name ?? "");
  const [price, setPrice] = useState(String(service?.price ?? 0));
  const [duration, setDuration] = useState(String(service?.duration ?? 45));
  if (!service) return null;

  function save() {
    store.updateService(serviceId, {
      name,
      price: Number(price),
      duration: Number(duration)
    });
  }

  return (
    <div className="rounded-lg bg-white p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-[1fr_120px_120px]">
        <Field label="Servicio">
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Precio">
          <Input type="number" value={price} onChange={(event) => setPrice(event.target.value)} />
        </Field>
        <Field label="Minutos">
          <Input type="number" value={duration} onChange={(event) => setDuration(event.target.value)} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-steel/60">{formatMoney(Number(price || 0))} · {duration} min</p>
        <div className="flex gap-2">
          <Button type="button" onClick={save} className="px-3">
            <Save size={16} />
            Guardar
          </Button>
          <Button type="button" variant="ghost" onClick={() => store.toggleService(serviceId)}>
            {service.active ? "Activo" : "Inactivo"}
          </Button>
          <Button type="button" variant="danger" onClick={() => store.deleteService(serviceId)} className="px-3">
            <Trash2 size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}

function PosModule({ store }: { store: AgendaStore }) {
  const payableAppointments = store.appointments.filter((appointment) => appointment.status === "atendida" && !appointment.sentToPos);
  const services = store.services.filter((service) => service.active);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [barberId, setBarberId] = useState(store.barbers[0]?.id ?? "");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Efectivo");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportStartDate, setReportStartDate] = useState(todayIso());
  const [reportEndDate, setReportEndDate] = useState(todayIso());
  const [balanceIncome, setBalanceIncome] = useState("0");
  const [balanceExpenses, setBalanceExpenses] = useState("0");
  const [balanceDebts, setBalanceDebts] = useState("0");
  const [balanceFixedCosts, setBalanceFixedCosts] = useState("0");
  const rangeStart = reportStartDate <= reportEndDate ? reportStartDate : reportEndDate;
  const rangeEnd = reportStartDate <= reportEndDate ? reportEndDate : reportStartDate;
  const rangeSales = store.sales.filter((sale) => {
    const saleDate = sale.createdAt.slice(0, 10);
    return saleDate >= rangeStart && saleDate <= rangeEnd;
  });
  const rangeTotal = rangeSales.reduce((sum, sale) => sum + sale.total, 0);
  const rangeTickets = rangeSales.length;
  const averageTicket = rangeTickets ? rangeTotal / rangeTickets : 0;
  const salesByPayment = payments.map((payment) => ({
    payment,
    total: rangeSales.filter((sale) => sale.paymentMethod === payment).reduce((sum, sale) => sum + sale.total, 0)
  }));
  const salesByBarber = store.barbers.map((barber) => {
    const barberSales = rangeSales.filter((sale) => sale.barberId === barber.id);
    const total = barberSales.reduce((sum, sale) => sum + sale.total, 0);
    const commissionRate = barber.commissionRate ?? 40;
    const baseSalary = barber.baseSalary ?? 0;
    const dailySalary = baseSalary / 26;
    const commission = total * (commissionRate / 100);
    return {
      barber,
      services: barberSales.length,
      total,
      commissionRate,
      baseSalary,
      dailySalary,
      commission,
      payout: dailySalary + commission
    };
  });
  const balanceValues = {
    income: toCurrencyNumber(balanceIncome),
    expenses: toCurrencyNumber(balanceExpenses),
    debts: toCurrencyNumber(balanceDebts),
    fixedCosts: toCurrencyNumber(balanceFixedCosts)
  };
  const balanceTotal = balanceValues.income - balanceValues.expenses - balanceValues.debts - balanceValues.fixedCosts;
  const balanceRows = [
    { label: "Ingresos", value: balanceValues.income, tone: "bg-emerald-500" },
    { label: "Egresos", value: balanceValues.expenses, tone: "bg-red-500" },
    { label: "Deudas", value: balanceValues.debts, tone: "bg-amber-500" },
    { label: "Costos fijos", value: balanceValues.fixedCosts, tone: "bg-sky-500" }
  ];
  const maxBalanceValue = Math.max(...balanceRows.map((row) => row.value), Math.abs(balanceTotal), 1);

  function quickSale(event: FormEvent) {
    event.preventDefault();
    store.createSale({ serviceId, barberId, paymentMethod });
  }

  return (
    <div className="space-y-5">
      <Header icon={<CircleDollarSign />} title="Punto de venta" subtitle="Cobro de citas atendidas, venta rápida e historial." />
      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <div className="rounded-lg bg-white p-4 shadow-sm">
          <h3 className="font-semibold">Citas listas para cobrar</h3>
          <div className="mt-4 space-y-3">
            {payableAppointments.map((appointment) => {
              const client = store.getClient(appointment.clientId);
              const service = store.getService(appointment.serviceId);
              const barber = store.getBarber(appointment.barberId);
              return (
                <div key={appointment.id} className="flex items-center justify-between gap-3 rounded-md border border-black/10 p-3">
                  <div>
                    <p className="font-semibold">{client?.name}</p>
                    <p className="text-sm text-steel/60">{service?.name} · {barber?.name}</p>
                  </div>
                  <Button
                    type="button"
                    onClick={() =>
                      store.createSale({
                        appointmentId: appointment.id,
                        clientId: appointment.clientId,
                        serviceId: appointment.serviceId,
                        barberId: appointment.barberId,
                        paymentMethod
                      })
                    }
                  >
                    <CreditCard size={17} />
                    Cobrar
                  </Button>
                </div>
              );
            })}
            {!payableAppointments.length ? <p className="text-sm text-steel/60">No hay citas pendientes de cobro.</p> : null}
          </div>
        </div>
        <form onSubmit={quickSale} className="rounded-lg bg-white p-4 shadow-sm">
          <h3 className="font-semibold">Venta rápida</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Servicio">
              <Select value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
                {services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
              </Select>
            </Field>
            <Field label="Barbero">
              <Select value={barberId} onChange={(event) => setBarberId(event.target.value)}>
                {store.barbers.map((barber) => <option key={barber.id} value={barber.id}>{barber.name}</option>)}
              </Select>
            </Field>
            <Field label="Método de pago">
              <Select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}>
                {payments.map((payment) => <option key={payment} value={payment}>{payment}</option>)}
              </Select>
            </Field>
            <div className="flex items-end">
              <Button type="submit" className="w-full"><BadgeDollarSign size={17} />Registrar</Button>
            </div>
          </div>
        </form>
      </div>

      <section className="rounded-lg bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-semibold">Calculadora de equilibrio</h3>
            <p className="mt-1 text-sm text-steel/60">Compara ingresos contra egresos, deudas y costos fijos.</p>
          </div>
          <Button type="button" variant="ghost" onClick={() => setBalanceIncome(String(rangeTotal))}>
            Usar ventas del periodo
          </Button>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Ingresos">
              <Input type="number" min="0" value={balanceIncome} onChange={(event) => setBalanceIncome(event.target.value)} />
            </Field>
            <Field label="Egresos">
              <Input type="number" min="0" value={balanceExpenses} onChange={(event) => setBalanceExpenses(event.target.value)} />
            </Field>
            <Field label="Deudas">
              <Input type="number" min="0" value={balanceDebts} onChange={(event) => setBalanceDebts(event.target.value)} />
            </Field>
            <Field label="Costos fijos">
              <Input type="number" min="0" value={balanceFixedCosts} onChange={(event) => setBalanceFixedCosts(event.target.value)} />
            </Field>
            <div className={`sm:col-span-2 rounded-lg p-4 ${balanceTotal >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
              <p className="text-xs font-bold uppercase">Total de equilibrio</p>
              <p className="mt-1 text-3xl font-bold">{formatMoney(balanceTotal)}</p>
            </div>
          </div>

          <div className="rounded-lg border border-black/10 p-4">
            <div className="grid gap-3">
              {[...balanceRows, { label: "Total", value: Math.abs(balanceTotal), tone: balanceTotal >= 0 ? "bg-emerald-600" : "bg-red-600" }].map((row) => (
                <div key={row.label} className="grid gap-2 text-sm sm:grid-cols-[110px_1fr_120px] sm:items-center">
                  <span className="font-semibold text-steel">{row.label}</span>
                  <div className="h-4 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={`h-full rounded-full ${row.tone}`}
                      style={{ width: `${Math.max((row.value / maxBalanceValue) * 100, row.value ? 4 : 0)}%` }}
                    />
                  </div>
                  <strong className={row.label === "Total" ? (balanceTotal >= 0 ? "text-emerald-700" : "text-red-700") : "text-ink"}>
                    {row.label === "Total" ? formatMoney(balanceTotal) : formatMoney(row.value)}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg bg-white shadow-sm">
        <button
          type="button"
          className="flex min-h-14 w-full items-center justify-between gap-4 border-b border-black/10 px-4 text-left hover:bg-black/5"
          onClick={() => setReportOpen((value) => !value)}
        >
          <div>
            <h3 className="font-semibold text-ink">Análisis de ventas y comisiones</h3>
            <p className="text-sm text-steel/60">{rangeStart} al {rangeEnd} · {formatMoney(rangeTotal)}</p>
          </div>
          <ChevronDown size={20} className={`text-[#8547d7] transition ${reportOpen ? "rotate-180" : ""}`} />
        </button>

        {reportOpen ? (
          <div className="space-y-4 p-4">
            <div className="grid gap-4 rounded-lg border border-black/10 bg-[#f7f8f9] p-4 lg:grid-cols-[1fr_1fr_1.5fr]">
              <Field label="Desde">
                <Input type="date" value={reportStartDate} onChange={(event) => setReportStartDate(event.target.value)} />
              </Field>
              <Field label="Hasta">
                <Input type="date" value={reportEndDate} onChange={(event) => setReportEndDate(event.target.value)} />
              </Field>
              <div className="grid content-end gap-1 text-sm text-steel/70">
                <p className="font-semibold text-ink">Calculando rango personalizado</p>
                <p>El sistema analiza todas las ventas cobradas entre las fechas elegidas.</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Ventas del periodo" value={formatMoney(rangeTotal)} />
              <Stat label="Servicios cobrados" value={String(rangeTickets)} />
              <Stat label="Ticket promedio" value={formatMoney(averageTicket)} />
            </div>

            <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
              <div className="rounded-lg border border-black/10 bg-white p-4">
                <h3 className="font-semibold">Corte por método de pago</h3>
                <div className="mt-4 grid gap-2">
                  {salesByPayment.map(({ payment, total }) => (
                    <div key={payment} className="flex items-center justify-between gap-3 rounded-md border border-black/10 p-3 text-sm">
                      <span className="font-medium">{payment}</span>
                      <strong>{formatMoney(total)}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-black/10 bg-white">
                <div className="border-b border-black/10 p-4">
                  <h3 className="font-semibold">Comisiones + sueldo</h3>
                  <p className="text-sm text-steel/60">Sueldo calculado como sueldo mensual / 26 días por cada día del rango.</p>
                </div>
                <div className="overflow-x-auto">
                  <div className="min-w-[760px]">
                    <div className="grid grid-cols-[1.1fr_90px_120px_110px_120px_120px] gap-3 border-b border-black/10 bg-[#f7f8f9] px-4 py-3 text-xs font-bold uppercase text-steel/60">
                      <span>Profesional</span>
                      <span>Servicios</span>
                      <span>Venta</span>
                      <span>Comisión</span>
                      <span>Sueldo</span>
                      <span>Total a pagar</span>
                    </div>
                    {salesByBarber.map(({ barber, services: serviceCount, total, commissionRate, commission, dailySalary, payout }) => {
                      const salaryForRange = dailySalary * getInclusiveDayCount(rangeStart, rangeEnd);
                      return (
                        <div key={barber.id} className="grid grid-cols-[1.1fr_90px_120px_110px_120px_120px] gap-3 border-b border-black/5 px-4 py-3 text-sm last:border-b-0">
                          <span className="font-semibold">{barber.name}</span>
                          <span>{serviceCount}</span>
                          <span>{formatMoney(total)}</span>
                          <span>{formatMoney(commission)} <span className="text-xs text-steel/50">({commissionRate}%)</span></span>
                          <span>{formatMoney(salaryForRange)}</span>
                          <strong>{formatMoney(salaryForRange + commission)}</strong>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-black/10 bg-white p-4">
              <h3 className="font-semibold">Historial de ventas del periodo</h3>
              <div className="mt-4 space-y-2">
                {rangeSales.map((sale) => (
                  <div key={sale.id} className="grid gap-2 rounded-md border border-black/10 p-3 text-sm sm:grid-cols-[110px_1fr_1fr_1fr_120px]">
                    <span>{sale.createdAt.slice(0, 10)}</span>
                    <span>{store.getService(sale.serviceId)?.name}</span>
                    <span>{store.getBarber(sale.barberId)?.name}</span>
                    <span>{sale.paymentMethod}</span>
                    <strong>{formatMoney(sale.total)}</strong>
                  </div>
                ))}
                {!rangeSales.length ? <p className="text-sm text-steel/60">No hay ventas registradas en este rango.</p> : null}
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function ClientsModule({ store }: { store: AgendaStore }) {
  return (
    <div className="space-y-5">
      <Header icon={<WalletCards />} title="Clientes y wallet" subtitle="Lealtad por WhatsApp, visitas atendidas e ID único para Wallet futura." />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {store.clients.map((client) => {
          const progress = Math.min(client.loyaltyVisits, 10);
          return (
            <div key={client.id} className="rounded-lg bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{client.name}</p>
                  <p className="text-sm text-steel/60">{client.whatsapp}</p>
                </div>
                <ShieldCheck className="text-gold" size={22} />
              </div>
              <p className="mt-4 text-xs uppercase text-steel/50">ID cliente</p>
              <p className="font-mono text-sm">{client.id}</p>
              <div className="mt-4">
                <div className="flex justify-between text-sm">
                  <span>Progreso de lealtad</span>
                  <strong>{progress}/10</strong>
                </div>
                <div className="mt-2 h-2 rounded-full bg-zinc-200">
                  <div className="h-2 rounded-full bg-gold" style={{ width: `${progress * 10}%` }} />
                </div>
                <p className="mt-2 text-sm text-steel/60">Cada 10 cortes: beneficio o descuento.</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Header({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-md bg-ink text-gold">{icon}</div>
        <div>
          <h2 className="text-2xl font-semibold">{title}</h2>
          <p className="text-sm text-steel/60">{subtitle}</p>
        </div>
      </div>
      <Badge className="bg-ink text-gold-soft">
        <Clock3 size={14} className="mr-1" />
        {todayIso()}
      </Badge>
    </div>
  );
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatLongDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(`${value}T12:00:00`));
}

function shiftDate(value: string, amount: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return date.toISOString().slice(0, 10);
}

function shiftMonth(value: string, amount: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setMonth(date.getMonth() + amount);
  return date.toISOString().slice(0, 10);
}

function getWeekDays(value: string) {
  const date = new Date(`${value}T12:00:00`);
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return {
      date: day.toISOString().slice(0, 10),
      weekday: new Intl.DateTimeFormat("es-MX", { weekday: "short" }).format(day),
      day: day.getDate()
    };
  });
}

function isDateInWeek(value: string, anchorDate: string) {
  return getWeekDays(anchorDate).some((day) => day.date === value);
}

function formatWeekRange(value: string) {
  const days = getWeekDays(value);
  const first = new Date(`${days[0].date}T12:00:00`);
  const last = new Date(`${days[6].date}T12:00:00`);
  const firstText = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" }).format(first);
  const lastText = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" }).format(last);
  return `${firstText} - ${lastText}`;
}

function formatRefreshAge(value: Date, _tick: number) {
  const seconds = Math.max(0, Math.floor((Date.now() - value.getTime()) / 1000));
  if (seconds < 10) return "ahora";
  if (seconds < 60) return `hace ${seconds} seg`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `hace ${hours} h`;
}

function getInclusiveDayCount(start: string, end: string) {
  const startDate = new Date(`${start}T12:00:00`);
  const endDate = new Date(`${end}T12:00:00`);
  const diff = Math.abs(endDate.getTime() - startDate.getTime());
  return Math.floor(diff / (24 * 60 * 60 * 1000)) + 1;
}

function toCurrencyNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(parsed, 0) : 0;
}

function monthName(month: number) {
  return new Intl.DateTimeFormat("es-MX", { month: "long" }).format(new Date(2026, month, 1));
}

function toDateValue(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function toMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function fromMinutes(value: number) {
  const hours = String(Math.floor(value / 60)).padStart(2, "0");
  const minutes = String(value % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}
