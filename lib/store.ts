"use client";

import { useEffect, useMemo, useState } from "react";
import { initialData } from "@/lib/seed";
import {
  AppSettings,
  AppData,
  Appointment,
  Barber,
  Client,
  PaymentMethod,
  Sale,
  ScheduleBlock,
  Service
} from "@/lib/types";

const STORAGE_KEY = "genuinos-mid-agenda:v1";
const SLOT_STEP = 30;
const DEFAULT_SETTINGS: AppSettings = {
  branchName: "Genuinos MID"
};

export function useAgendaStore() {
  const [data, setData] = useState<AppData>(initialData);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setData(normalizeData(JSON.parse(stored)));
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data, ready]);

  const api = useMemo(() => {
    const settings = data.settings ?? DEFAULT_SETTINGS;
    const findOrCreateClient = (name: string, whatsapp: string): Client => {
      const normalized = whatsapp.replace(/\D/g, "");
      const existing = data.clients.find((client) => client.whatsapp.replace(/\D/g, "") === normalized);
      if (existing) {
        return { ...existing, name: name.trim() || existing.name };
      }
      return {
        id: createId("cli"),
        name,
        whatsapp: normalized,
        loyaltyVisits: 0,
        createdAt: new Date().toISOString()
      };
    };

    return {
      data,
      setData,
      resetDemoData: () => setData(initialData),
      refreshFromStorage: () => {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        setData(stored ? normalizeData(JSON.parse(stored)) : initialData);
      },
      settings,
      services: data.services,
      barbers: data.barbers,
      clients: data.clients,
      appointments: data.appointments,
      sales: data.sales,
      blocks: data.blocks,
      getService: (id: string) => data.services.find((service) => service.id === id),
      getBarber: (id: string) => data.barbers.find((barber) => barber.id === id),
      getClient: (id: string) => data.clients.find((client) => client.id === id),
      updateSettings: (patch: Partial<AppSettings>) => {
        setData((current) => ({
          ...current,
          settings: { ...(current.settings ?? DEFAULT_SETTINGS), ...patch }
        }));
      },
      updateClient: (clientId: string, patch: Partial<Omit<Client, "id" | "createdAt">>) => {
        setData((current) => ({
          ...current,
          clients: current.clients.map((client) =>
            client.id === clientId ? { ...client, ...patch } : client
          )
        }));
      },
      availableSlots: (date: string, barberId: string, serviceId: string) =>
        getAvailableSlots(data, date, barberId, serviceId),
      createAppointment: (input: {
        name: string;
        whatsapp: string;
        serviceId: string;
        barberId: string;
        date: string;
        time: string;
        notes?: string;
        status?: Appointment["status"];
      }) => {
        const client = findOrCreateClient(input.name, input.whatsapp);
        const appointment: Appointment = {
          id: createId("apt"),
          clientId: client.id,
          serviceId: input.serviceId,
          barberId: input.barberId,
          date: input.date,
          time: input.time,
          notes: input.notes?.trim(),
          status: input.status ?? "pendiente",
          createdAt: new Date().toISOString()
        };

        setData((current) => ({
          ...current,
          clients: upsertClient(current.clients, client),
          appointments: [appointment, ...current.appointments]
        }));

        return appointment;
      },
      updateAppointmentStatus: (appointmentId: string, status: Appointment["status"]) => {
        setData((current) => ({
          ...current,
          appointments: current.appointments.map((appointment) =>
            appointment.id === appointmentId ? { ...appointment, status } : appointment
          )
        }));
      },
      cancelAppointment: (appointmentId: string) => {
        setData((current) => ({
          ...current,
          appointments: current.appointments.map((appointment) =>
            appointment.id === appointmentId ? { ...appointment, status: "cancelada" } : appointment
          )
        }));
      },
      editAppointment: (appointmentId: string, patch: Partial<Appointment>) => {
        setData((current) => ({
          ...current,
          appointments: current.appointments.map((appointment) =>
            appointment.id === appointmentId ? { ...appointment, ...patch } : appointment
          )
        }));
      },
      addService: (service: Omit<Service, "id">) => {
        setData((current) => ({
          ...current,
          services: [{ ...service, id: createId("srv") }, ...current.services]
        }));
      },
      updateService: (serviceId: string, patch: Partial<Omit<Service, "id">>) => {
        setData((current) => ({
          ...current,
          services: current.services.map((service) =>
            service.id === serviceId ? { ...service, ...patch } : service
          )
        }));
      },
      toggleService: (serviceId: string) => {
        setData((current) => ({
          ...current,
          services: current.services.map((service) =>
            service.id === serviceId ? { ...service, active: !service.active } : service
          )
        }));
      },
      deleteService: (serviceId: string) => {
        setData((current) => ({
          ...current,
          services: current.services.filter((service) => service.id !== serviceId),
          barbers: current.barbers.map((barber) => ({
            ...barber,
            serviceIds: barber.serviceIds.filter((id) => id !== serviceId)
          }))
        }));
      },
      addBarber: (barber: Omit<Barber, "id">) => {
        setData((current) => ({
          ...current,
          barbers: [{ ...barber, id: createId("bar") }, ...current.barbers]
        }));
      },
      updateBarber: (barberId: string, patch: Partial<Omit<Barber, "id">>) => {
        setData((current) => ({
          ...current,
          barbers: current.barbers.map((barber) =>
            barber.id === barberId ? { ...barber, ...patch } : barber
          )
        }));
      },
      toggleBarber: (barberId: string) => {
        setData((current) => ({
          ...current,
          barbers: current.barbers.map((barber) =>
            barber.id === barberId ? { ...barber, active: !barber.active } : barber
          )
        }));
      },
      deleteBarber: (barberId: string) => {
        setData((current) => ({
          ...current,
          barbers: current.barbers.filter((barber) => barber.id !== barberId)
        }));
      },
      addBlock: (block: Omit<ScheduleBlock, "id">) => {
        setData((current) => ({
          ...current,
          blocks: [{ ...block, id: createId("blk") }, ...current.blocks]
        }));
      },
      deleteBlock: (blockId: string) => {
        setData((current) => ({
          ...current,
          blocks: current.blocks.filter((block) => block.id !== blockId)
        }));
      },
      createSale: (input: {
        appointmentId?: string;
        serviceId: string;
        barberId: string;
        clientId?: string;
        paymentMethod: PaymentMethod;
      }) => {
        const service = data.services.find((item) => item.id === input.serviceId);
        const sale: Sale = {
          id: createId("sale"),
          appointmentId: input.appointmentId,
          serviceId: input.serviceId,
          barberId: input.barberId,
          clientId: input.clientId,
          paymentMethod: input.paymentMethod,
          total: service?.price ?? 0,
          createdAt: new Date().toISOString()
        };

        setData((current) => ({
          ...current,
          sales: [sale, ...current.sales],
          appointments: current.appointments.map((appointment) =>
            appointment.id === input.appointmentId
              ? { ...appointment, status: "atendida", sentToPos: true }
              : appointment
          ),
          clients: current.clients.map((client) =>
            client.id === input.clientId
              ? { ...client, loyaltyVisits: client.loyaltyVisits + 1 }
              : client
          )
        }));
      }
    };
  }, [data]);

  return api;
}

export type AgendaStore = ReturnType<typeof useAgendaStore>;

function normalizeData(data: AppData): AppData {
  return {
    ...data,
    settings: data.settings ?? DEFAULT_SETTINGS
  };
}

export function createWhatsAppUrl(input: {
  name: string;
  whatsapp: string;
  date: string;
  time: string;
  barber: string;
}) {
  const message = `Hola ${input.name}, te recordamos tu cita en Genuinos Mid Barbería el día ${formatDate(input.date)} a las ${input.time} con ${input.barber}.`;
  return `https://wa.me/52${input.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export function createGoogleCalendarUrl(input: {
  clientName: string;
  phone: string;
  serviceName: string;
  barberName: string;
  date: string;
  time: string;
  duration: number;
  notes?: string;
}) {
  const start = new Date(`${input.date}T${input.time}:00`);
  const end = new Date(start.getTime() + input.duration * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Cita Genuinos Mid: ${input.clientName}`,
    dates: `${toGoogleCalendarDate(start)}/${toGoogleCalendarDate(end)}`,
    details: [
      `Cliente: ${input.clientName}`,
      `Telefono: ${input.phone}`,
      `Servicio: ${input.serviceName}`,
      `Barbero: ${input.barberName}`,
      input.notes ? `Notas: ${input.notes}` : ""
    ].filter(Boolean).join("\n"),
    location: "Genuinos Mid Barberia",
    ctz: "America/Merida"
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
  }).format(value);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "short",
    day: "2-digit",
    month: "short"
  }).format(new Date(`${value}T12:00:00`));
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function getAvailableSlots(data: AppData, date: string, barberId: string, serviceId: string) {
  const barber = data.barbers.find((item) => item.id === barberId && item.active);
  const service = data.services.find((item) => item.id === serviceId && item.active);
  if (!barber || !service || !barber.serviceIds.includes(serviceId)) return [];

  const day = new Date(`${date}T12:00:00`).getDay();
  if (!barber.workDays.includes(day)) return [];

  const start = toMinutes(barber.startTime);
  const end = toMinutes(barber.endTime);
  const busy = data.appointments
    .filter((appointment) => {
      return (
        appointment.date === date &&
        appointment.barberId === barberId &&
        appointment.status !== "cancelada"
      );
    })
    .map((appointment) => {
      const appointmentService = data.services.find((item) => item.id === appointment.serviceId);
      const slotStart = toMinutes(appointment.time);
      return { start: slotStart, end: slotStart + (appointmentService?.duration ?? SLOT_STEP) };
    });

  const blocks = data.blocks
    .filter((block) => block.date === date && block.barberId === barberId)
    .map((block) => ({ start: toMinutes(block.startTime), end: toMinutes(block.endTime) }));

  const breaks = barber.breaks.map((item) => ({ start: toMinutes(item.start), end: toMinutes(item.end) }));
  const unavailable = [...busy, ...blocks, ...breaks];
  const slots: string[] = [];

  for (let minute = start; minute + service.duration <= end; minute += SLOT_STEP) {
    const candidate = { start: minute, end: minute + service.duration };
    const overlaps = unavailable.some((range) => candidate.start < range.end && candidate.end > range.start);
    if (!overlaps) slots.push(fromMinutes(minute));
  }

  return slots;
}

function upsertClient(clients: Client[], client: Client) {
  const exists = clients.some((item) => item.id === client.id);
  if (!exists) return [client, ...clients];
  return clients.map((item) => (item.id === client.id ? client : item));
}

function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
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

function toGoogleCalendarDate(value: Date) {
  return value.toISOString().replace(/[-:]|\.\d{3}/g, "");
}
