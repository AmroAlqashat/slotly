import 'dotenv/config';
import bcrypt from 'bcrypt';
import { addDays, addMinutes } from 'date-fns';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  AppointmentStatus,
  BusinessCategory,
  PrismaClient,
  UserRole,
} from '../src/generated/prisma/client';
import { APP_TIMEZONE } from '../src/common/constants/time';
import { buildWeeklyAvailability } from '../src/common/helper/build-weekly-availabilty';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const SEED_PASSWORD = 'adminadmin';

const customers = [
  {
    email: 'admin@gmail.com',
    firstName: 'Admin',
    lastName: 'User',
    phone: '+962790000001',
  },
  {
    email: 'sara@example.com',
    firstName: 'Sara',
    lastName: 'Haddad',
    phone: '+962790000002',
  },
];

const businesses = [
  {
    email: 'glow-salon@example.com',
    ownerFirstName: 'Lina',
    ownerLastName: 'Khoury',
    businessName: 'Glow Salon',
    businessCategory: BusinessCategory.HAIR_AND_BEAUTY,
    description: 'Haircuts, coloring, and styling by experienced stylists.',
    address: 'Rainbow St 12, Amman',
    phone: '+962791000001',
    services: [
      { name: 'Haircut', durationMinutes: 30, price: 15 },
      { name: 'Hair coloring', durationMinutes: 90, price: 45 },
      { name: 'Blow dry', durationMinutes: 30, price: 10 },
    ],
  },
  {
    email: 'sharp-barbers@example.com',
    ownerFirstName: 'Omar',
    ownerLastName: 'Nasser',
    businessName: 'Sharp Barbers',
    businessCategory: BusinessCategory.HAIR_AND_BEAUTY,
    description: 'Classic cuts and beard trims in a relaxed setting.',
    address: 'Wakalat St 5, Amman',
    phone: '+962791000002',
    services: [
      { name: 'Classic cut', durationMinutes: 30, price: 8 },
      { name: 'Beard trim', durationMinutes: 15, price: 5 },
    ],
  },
  {
    email: 'nail-studio@example.com',
    ownerFirstName: 'Rana',
    ownerLastName: 'Saleh',
    businessName: 'Polish Nail Studio',
    businessCategory: BusinessCategory.HAIR_AND_BEAUTY,
    description: 'Manicures, pedicures, and nail art.',
    address: 'Abdoun Circle 3, Amman',
    phone: '+962791000003',
    services: [
      { name: 'Manicure', durationMinutes: 45, price: 12 },
      { name: 'Pedicure', durationMinutes: 60, price: 15 },
    ],
  },
  {
    email: 'calm-spa@example.com',
    ownerFirstName: 'Dina',
    ownerLastName: 'Awad',
    businessName: 'Calm Spa',
    businessCategory: BusinessCategory.HEALTH_AND_WELLNESS,
    description: 'Massages and relaxing treatments to unwind.',
    address: 'Zahran St 22, Amman',
    phone: '+962791000004',
    services: [
      { name: 'Swedish massage', durationMinutes: 60, price: 35 },
      { name: 'Deep tissue massage', durationMinutes: 60, price: 40 },
      { name: 'Facial', durationMinutes: 45, price: 30 },
    ],
  },
  {
    email: 'smile-dental@example.com',
    ownerFirstName: 'Khaled',
    ownerLastName: 'Mansour',
    businessName: 'Smile Dental Clinic',
    businessCategory: BusinessCategory.HEALTH_AND_WELLNESS,
    description: 'Checkups, cleaning, and whitening.',
    address: 'Gardens St 18, Amman',
    phone: '+962791000005',
    services: [
      { name: 'Checkup', durationMinutes: 30, price: 20 },
      { name: 'Teeth cleaning', durationMinutes: 45, price: 35 },
    ],
  },
  {
    email: 'physio-plus@example.com',
    ownerFirstName: 'Hala',
    ownerLastName: 'Qasem',
    businessName: 'Physio Plus',
    businessCategory: BusinessCategory.HEALTH_AND_WELLNESS,
    description: 'Physiotherapy sessions for recovery and pain relief.',
    address: 'Medical City St 9, Amman',
    phone: '+962791000006',
    services: [
      { name: 'Assessment', durationMinutes: 45, price: 25 },
      { name: 'Therapy session', durationMinutes: 60, price: 30 },
    ],
  },
  {
    email: 'iron-gym@example.com',
    ownerFirstName: 'Yazan',
    ownerLastName: 'Fakhoury',
    businessName: 'Iron Gym',
    businessCategory: BusinessCategory.FITNESS_AND_TRAINING,
    description: 'Personal training sessions and group classes.',
    address: 'Mecca St 40, Amman',
    phone: '+962791000007',
    services: [
      { name: 'Personal training', durationMinutes: 60, price: 20 },
      { name: 'Body assessment', durationMinutes: 30, price: 10 },
    ],
  },
  {
    email: 'flow-yoga@example.com',
    ownerFirstName: 'Maya',
    ownerLastName: 'Shami',
    businessName: 'Flow Yoga',
    businessCategory: BusinessCategory.FITNESS_AND_TRAINING,
    description: 'Private yoga and pilates sessions for all levels.',
    address: 'Jabal Amman 2nd Circle, Amman',
    phone: '+962791000008',
    services: [
      { name: 'Private yoga', durationMinutes: 60, price: 25 },
      { name: 'Pilates', durationMinutes: 45, price: 20 },
    ],
  },
  {
    email: 'box-club@example.com',
    ownerFirstName: 'Fadi',
    ownerLastName: 'Hijazi',
    businessName: 'Box Club',
    businessCategory: BusinessCategory.FITNESS_AND_TRAINING,
    description: 'Boxing lessons and conditioning.',
    address: 'Khalda St 11, Amman',
    phone: '+962791000009',
    services: [{ name: 'Boxing lesson', durationMinutes: 60, price: 18 }],
  },
  {
    email: 'bright-consulting@example.com',
    ownerFirstName: 'Sami',
    ownerLastName: 'Rashid',
    businessName: 'Bright Consulting',
    businessCategory: BusinessCategory.CONSULTING,
    description: 'Business strategy and startup advice.',
    address: 'King Hussein Business Park, Amman',
    phone: '+962791000010',
    services: [
      { name: 'Strategy call', durationMinutes: 60, price: 80 },
      { name: 'Quick consultation', durationMinutes: 30, price: 40 },
    ],
  },
  {
    email: 'career-coach@example.com',
    ownerFirstName: 'Noor',
    ownerLastName: 'Abbadi',
    businessName: 'Career Coach',
    businessCategory: BusinessCategory.CONSULTING,
    description: 'CV reviews and interview practice.',
    address: 'Shmeisani St 7, Amman',
    phone: '+962791000011',
    services: [
      { name: 'CV review', durationMinutes: 45, price: 25 },
      { name: 'Mock interview', durationMinutes: 60, price: 35 },
    ],
  },
  {
    email: 'quick-fix-auto@example.com',
    ownerFirstName: 'Ahmad',
    ownerLastName: 'Zoubi',
    businessName: 'Quick Fix Auto',
    businessCategory: BusinessCategory.AUTO_SERVICES,
    description: 'Oil changes, tire service, and diagnostics.',
    address: 'Airport Rd 7, Amman',
    phone: '+962791000012',
    services: [
      { name: 'Oil change', durationMinutes: 30, price: 25 },
      { name: 'Diagnostics', durationMinutes: 60, price: 30 },
    ],
  },
  {
    email: 'shine-wash@example.com',
    ownerFirstName: 'Tariq',
    ownerLastName: 'Hamdan',
    businessName: 'Shine Car Wash',
    businessCategory: BusinessCategory.AUTO_SERVICES,
    description: 'Interior and exterior car cleaning.',
    address: 'Sweileh St 30, Amman',
    phone: '+962791000013',
    services: [
      { name: 'Exterior wash', durationMinutes: 30, price: 7 },
      { name: 'Full detailing', durationMinutes: 120, price: 40 },
    ],
  },
  {
    email: 'tire-pro@example.com',
    ownerFirstName: 'Basel',
    ownerLastName: 'Odeh',
    businessName: 'Tire Pro',
    businessCategory: BusinessCategory.AUTO_SERVICES,
    description: 'Tire replacement, balancing, and alignment.',
    address: 'Marka St 14, Amman',
    phone: '+962791000014',
    services: [{ name: 'Wheel alignment', durationMinutes: 45, price: 20 }],
  },
];

function atLocalTime(daysFromToday: number, time: string) {
  const date = formatInTimeZone(
    addDays(new Date(), daysFromToday),
    APP_TIMEZONE,
    'yyyy-MM-dd',
  );
  return fromZonedTime(`${date}T${time}`, APP_TIMEZONE);
}

async function main() {
  await prisma.$transaction([
    prisma.appointments.deleteMany(),
    prisma.services.deleteMany(),
    prisma.availabilities.deleteMany(),
    prisma.customers.deleteMany(),
    prisma.businesses.deleteMany(),
    prisma.users.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash(
    SEED_PASSWORD,
    Number(process.env.SALT_ROUNDS),
  );

  const createdCustomers = await Promise.all(
    customers.map(({ email, ...customer }) =>
      prisma.customers.create({
        data: {
          ...customer,
          user: {
            create: { email, passwordHash, role: UserRole.CUSTOMER },
          },
        },
      }),
    ),
  );

  const createdBusinesses = await Promise.all(
    businesses.map(({ email, services, ...business }) =>
      prisma.businesses.create({
        data: {
          ...business,
          user: {
            create: { email, passwordHash, role: UserRole.BUSINESS },
          },
          services: { create: services },
        },
        include: { services: true },
      }),
    ),
  );

  await prisma.availabilities.createMany({
    data: createdBusinesses.flatMap((business) =>
      buildWeeklyAvailability(business.id, '09:00', '18:00'),
    ),
  });

  const [admin] = createdCustomers;
  const bookings = [
    { business: 0, daysFromToday: -3, time: '10:00', status: 'COMPLETED' },
    { business: 3, daysFromToday: 2, time: '11:00', status: 'CONFIRMED' },
    { business: 6, daysFromToday: 4, time: '14:00', status: 'PENDING' },
  ] as const;

  await prisma.appointments.createMany({
    data: bookings.map((booking) => {
      const business = createdBusinesses[booking.business];
      const service = business.services[0];
      const startsAt = atLocalTime(booking.daysFromToday, booking.time);
      return {
        customerId: admin.id,
        businessId: business.id,
        serviceId: service.id,
        price: service.price,
        startsAt,
        endsAt: addMinutes(startsAt, service.durationMinutes),
        status: AppointmentStatus[booking.status],
      };
    }),
  });

  console.log(
    `Seeded ${createdCustomers.length} customers, ${createdBusinesses.length} businesses, ${bookings.length} appointments`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
