"use client";

import { CalendarCheck, Check, Clock, Scissors, UserRound } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { AgendaStore, formatMoney, todayIso } from "@/lib/store";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

export function BookingPanel({ store }: { store: AgendaStore }) {
  const activeServices = store.services.filter((service) => service.active);
  const [serviceId, setServiceId] = useState(activeServices[0]?.id ?? "");
  const availableBarbers = store.barbers.filter(
    (barber) => barber.active && barber.serviceIds.includes(serviceId)
  );
  const [barberId, setBarberId] = useState(availableBarbers[0]?.id ?? "");
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const slots = useMemo(() => store.availableSlots(date, barberId, serviceId), [store, date, barberId, serviceId]);
  const selectedService = store.getService(serviceId);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name || !whatsapp || !serviceId || !barberId || !date || !time) return;
    store.createAppointment({ name, whatsapp, serviceId, barberId, date, time, notes });
    setConfirmed(true);
    setName("");
    setWhatsapp("");
    setNotes("");
    setTime("");
  }

  return (
    <section className="bg-ink text-white">
      <div className="mx-auto grid min-h-[680px] max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-8 lg:py-8">
        <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-[url('https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=1400&q=80')] bg-cover bg-center p-6 shadow-premium">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-sm text-gold-soft">
              <Scissors size={16} />
              Sistema profesional para barberías
            </div>
            <h1 className="mt-6 text-4xl font-semibold leading-tight sm:text-5xl">
              Genuinos Mid Agenda
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-white/78">
              Reserva tu lugar con el barbero correcto, en el horario correcto, sin cruces en agenda.
            </p>
          </div>
          <div className="mt-16 grid gap-3 sm:grid-cols-3">
            <MiniMetric icon={<CalendarCheck size={18} />} label="Reservas" value="sin dobles citas" />
            <MiniMetric icon={<UserRound size={18} />} label="Clientes" value="lealtad integrada" />
            <MiniMetric icon={<Clock size={18} />} label="Agenda" value="por barbero" />
          </div>
        </div>

        <form onSubmit={submit} className="rounded-lg bg-smoke p-5 text-ink shadow-premium sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase text-gold">Reserva pública</p>
              <h2 className="mt-1 text-2xl font-semibold">Agenda tu cita</h2>
            </div>
            {selectedService ? (
              <div className="rounded-md bg-white px-4 py-3 text-right shadow-sm">
                <p className="text-xs text-steel/60">Servicio</p>
                <p className="font-semibold">{formatMoney(selectedService.price)}</p>
              </div>
            ) : null}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Servicio">
              <Select
                value={serviceId}
                onChange={(event) => {
                  setServiceId(event.target.value);
                  setTime("");
                  const nextBarber = store.barbers.find(
                    (barber) => barber.active && barber.serviceIds.includes(event.target.value)
                  );
                  setBarberId(nextBarber?.id ?? "");
                }}
              >
                {activeServices.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} · {formatMoney(service.price)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Barbero">
              <Select
                value={barberId}
                onChange={(event) => {
                  setBarberId(event.target.value);
                  setTime("");
                }}
              >
                {availableBarbers.map((barber) => (
                  <option key={barber.id} value={barber.id}>
                    {barber.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Fecha">
              <Input min={todayIso()} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </Field>
            <Field label="Hora disponible">
              <Select value={time} onChange={(event) => setTime(event.target.value)}>
                <option value="">Selecciona hora</option>
                {slots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Nombre">
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Tu nombre" />
            </Field>
            <Field label="Teléfono / WhatsApp">
              <Input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder="9991234567" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notas">
                <Textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Ej. corte bajo, barba, llegaré 5 minutos antes"
                />
              </Field>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button type="submit">
              <Check size={18} />
              Confirmar reserva
            </Button>
            {confirmed ? <span className="text-sm font-medium text-green-700">Reserva creada correctamente.</span> : null}
          </div>
        </form>
      </div>
    </section>
  );
}

function MiniMetric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/12 bg-black/55 p-4 backdrop-blur">
      <div className="text-gold-soft">{icon}</div>
      <p className="mt-3 text-xs uppercase text-white/50">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}
