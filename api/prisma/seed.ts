import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import {
  EventCategory,
  PrismaClient,
  Role,
} from '../src/generated/prisma/client';
import { accommodations } from './accommodations';
import { vehicles } from './vehicles';

// Prisma 7 needs a driver adapter to connect
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Sample events (fictional names, real cities and venue locations)
const events = [
  {
    title: 'Savannah Sounds Festival',
    description:
      'Three days of Afro-fusion, benga and live bands on two outdoor stages, with food trucks and a craft market.',
    category: EventCategory.FESTIVAL,
    city: 'Nairobi',
    venue: 'Uhuru Gardens',
    latitude: -1.3218,
    longitude: 36.8087,
    startDate: '2027-03-12',
    endDate: '2027-03-14',
  },
  {
    title: 'East Africa Dev Summit',
    description:
      'Talks and workshops on cloud, AI and mobile money APIs for developers from across the region.',
    category: EventCategory.CONFERENCE,
    city: 'Nairobi',
    venue: 'KICC',
    latitude: -1.2884,
    longitude: 36.8233,
    startDate: '2027-04-20',
    endDate: '2027-04-21',
  },
  {
    title: 'Coastal Jazz Weekend',
    description:
      'Sunset jazz sessions by the ocean with local and visiting quartets.',
    category: EventCategory.MUSIC,
    city: 'Mombasa',
    venue: 'Fort Jesus Grounds',
    latitude: -4.0627,
    longitude: 39.6795,
    startDate: '2027-05-08',
    endDate: '2027-05-09',
  },
  {
    title: 'Lakeside Half Marathon',
    description:
      'A flat 21 km route along the shores of Lake Victoria, plus a 5 km fun run.',
    category: EventCategory.SPORTS,
    city: 'Kisumu',
    venue: 'Jomo Kenyatta Sports Ground',
    latitude: -0.0995,
    longitude: 34.7553,
    startDate: '2027-06-05',
    endDate: '2027-06-05',
  },
  {
    title: 'Rift Valley Rally Fan Days',
    description:
      'Watch the stages, meet the crews and enjoy the fan zone near Lake Naivasha.',
    category: EventCategory.SPORTS,
    city: 'Nakuru',
    venue: 'Naivasha Service Park',
    latitude: -0.7167,
    longitude: 36.4333,
    startDate: '2027-06-24',
    endDate: '2027-06-27',
  },
  {
    title: 'Nairobi Contemporary Art Fair',
    description:
      'Galleries and independent artists from across Africa show painting, sculpture and digital art.',
    category: EventCategory.ARTS,
    city: 'Nairobi',
    venue: 'Nairobi National Museum',
    latitude: -1.2735,
    longitude: 36.8143,
    startDate: '2027-07-16',
    endDate: '2027-07-18',
  },
  {
    title: 'Swahili Coast Food & Culture Festival',
    description: 'Cooking demos, taarab music and dhow races in the old town.',
    category: EventCategory.FESTIVAL,
    city: 'Mombasa',
    venue: 'Mama Ngina Waterfront',
    latitude: -4.0726,
    longitude: 39.6736,
    startDate: '2027-08-20',
    endDate: '2027-08-22',
  },
  {
    title: 'Kasarani Football Derby',
    description:
      'The season’s biggest league derby. Gates open three hours early.',
    category: EventCategory.SPORTS,
    city: 'Nairobi',
    venue: 'Moi International Sports Centre, Kasarani',
    latitude: -1.2219,
    longitude: 36.8918,
    startDate: '2027-09-11',
    endDate: '2027-09-11',
  },
];

// Prices in KES. VIP has only a few seats, so "sold out" is easy to demo.
function ticketTypesFor(category: EventCategory) {
  if (category === EventCategory.CONFERENCE) {
    return [
      {
        name: 'Standard',
        description: 'Both days, all talks',
        price: 6000,
        quantity: 300,
      },
      {
        name: 'Student',
        description: 'Valid student ID needed',
        price: 2500,
        quantity: 100,
      },
    ];
  }
  return [
    {
      name: 'Regular',
      description: 'General admission',
      price: 1500,
      quantity: 500,
    },
    {
      name: 'VIP',
      description: 'Front area and lounge',
      price: 5000,
      quantity: 3,
    },
  ];
}

async function main() {
  const plainPassword = process.env.SEED_USER_PASSWORD;
  if (!plainPassword) {
    throw new Error('Set SEED_USER_PASSWORD in .env before seeding.');
  }
  const password = await bcrypt.hash(plainPassword, 10);

  // upsert = create if missing, so the seed can run more than once
  for (const [email, name, role] of [
    ['admin@trippass.test', 'Admin User', Role.ADMIN],
    ['customer@trippass.test', 'Test Customer', Role.CUSTOMER],
  ] as const) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name, role, password },
    });
  }

  // Events have no unique field, so match on title to avoid duplicates
  for (const e of events) {
    const event =
      (await prisma.event.findFirst({ where: { title: e.title } })) ??
      (await prisma.event.create({
        data: {
          ...e,
          startDate: new Date(e.startDate),
          endDate: new Date(e.endDate),
        },
      }));

    // Ticket types: upsert on the (eventId, name) unique pair
    for (const t of ticketTypesFor(e.category)) {
      await prisma.ticketType.upsert({
        where: { eventId_name: { eventId: event.id, name: t.name } },
        update: {},
        create: { ...t, eventId: event.id },
      });
    }
  }
  // Places to stay: matched on name, created with their rooms if missing
  for (const { rooms, ...place } of accommodations) {
    const exists = await prisma.accommodation.findFirst({
      where: { name: place.name },
    });
    if (!exists) {
      await prisma.accommodation.create({
        data: {
          ...place,
          rooms: {
            create: rooms.map(([name, capacity, pricePerNight]) => ({
              name,
              capacity,
              pricePerNight,
            })),
          },
        },
      });
    }
  }

  // Rental cars: matched on name and city
  for (const vehicle of vehicles) {
    const exists = await prisma.vehicle.findFirst({
      where: { name: vehicle.name, city: vehicle.city },
    });
    if (!exists) {
      await prisma.vehicle.create({ data: vehicle });
    }
  }

  console.log(
    `Seeded 2 users and ${events.length} events with ticket types and ${accommodations.length} places to stay and ${vehicles.length} cars`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
