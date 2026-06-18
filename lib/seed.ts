import { AppData } from "@/lib/types";

export const initialData: AppData = {
  settings: {
    branchName: "Genuinos MID"
  },
  services: [
    {
      id: "srv-corte",
      name: "Corte",
      price: 250,
      duration: 45,
      active: true
    },
    {
      id: "srv-corte-barba",
      name: "Corte + barba",
      price: 350,
      duration: 60,
      active: true
    }
  ],
  barbers: [
    {
      id: "bar-ramon",
      name: "Ramón",
      photo: "",
      serviceIds: ["srv-corte", "srv-corte-barba"],
      workDays: [1, 2, 3, 4, 5, 6],
      startTime: "10:00",
      endTime: "20:00",
      breaks: [{ start: "14:00", end: "15:00" }],
      commissionRate: 40,
      baseSalary: 9000,
      active: true
    },
    {
      id: "bar-cesar",
      name: "César",
      photo: "",
      serviceIds: ["srv-corte", "srv-corte-barba"],
      workDays: [1, 2, 3, 4, 5, 6],
      startTime: "11:00",
      endTime: "19:00",
      breaks: [{ start: "15:00", end: "16:00" }],
      commissionRate: 40,
      baseSalary: 8500,
      active: true
    },
    {
      id: "bar-luis",
      name: "Luis",
      photo: "",
      serviceIds: ["srv-corte"],
      workDays: [2, 3, 4, 5, 6],
      startTime: "10:00",
      endTime: "18:00",
      breaks: [{ start: "13:30", end: "14:30" }],
      commissionRate: 35,
      baseSalary: 8000,
      active: true
    }
  ],
  clients: [
    {
      id: "cli-001",
      name: "Diego Paredes",
      whatsapp: "9991234567",
      loyaltyVisits: 4,
      createdAt: new Date().toISOString()
    },
    {
      id: "cli-002",
      name: "Marco Vela",
      whatsapp: "9997654321",
      loyaltyVisits: 8,
      createdAt: new Date().toISOString()
    }
  ],
  appointments: [
    {
      id: "apt-001",
      clientId: "cli-001",
      serviceId: "srv-corte",
      barberId: "bar-ramon",
      date: new Date().toISOString().slice(0, 10),
      time: "11:00",
      status: "confirmada",
      createdAt: new Date().toISOString()
    },
    {
      id: "apt-002",
      clientId: "cli-002",
      serviceId: "srv-corte-barba",
      barberId: "bar-cesar",
      date: new Date().toISOString().slice(0, 10),
      time: "16:00",
      status: "pendiente",
      createdAt: new Date().toISOString()
    }
  ],
  sales: [],
  blocks: [
    {
      id: "blk-001",
      barberId: "bar-luis",
      date: new Date().toISOString().slice(0, 10),
      startTime: "12:00",
      endTime: "13:00",
      reason: "Bloqueo manual"
    }
  ]
};
