export type AppointmentStatus = "pendiente" | "confirmada" | "atendida" | "cancelada";
export type PaymentMethod = "Efectivo" | "Tarjeta" | "Transferencia";
export type CalendarView = "diaria" | "semanal" | "mensual";

export type Service = {
  id: string;
  name: string;
  price: number;
  duration: number;
  active: boolean;
};

export type Barber = {
  id: string;
  name: string;
  photo?: string;
  serviceIds: string[];
  workDays: number[];
  startTime: string;
  endTime: string;
  breaks: { start: string; end: string }[];
  commissionRate?: number;
  baseSalary?: number;
  active: boolean;
};

export type Client = {
  id: string;
  name: string;
  whatsapp: string;
  loyaltyVisits: number;
  createdAt: string;
};

export type Appointment = {
  id: string;
  clientId: string;
  serviceId: string;
  barberId: string;
  date: string;
  time: string;
  notes?: string;
  status: AppointmentStatus;
  createdAt: string;
  sentToPos?: boolean;
};

export type Sale = {
  id: string;
  appointmentId?: string;
  clientId?: string;
  serviceId: string;
  barberId: string;
  paymentMethod: PaymentMethod;
  total: number;
  createdAt: string;
};

export type ScheduleBlock = {
  id: string;
  barberId: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
};

export type AppSettings = {
  branchName: string;
};

export type AppData = {
  settings?: AppSettings;
  services: Service[];
  barbers: Barber[];
  clients: Client[];
  appointments: Appointment[];
  sales: Sale[];
  blocks: ScheduleBlock[];
};
