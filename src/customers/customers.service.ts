import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AppointmentStatus, Prisma } from '../generated/prisma/client';
import { addDays, addMinutes } from 'date-fns';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { APP_TIMEZONE } from '../common/constants/time';
import { PasswordService } from '../common/services/password.service';
import { PrismaService } from '../prisma/prisma.service';
import { FilterAppointmentsDto } from '../common/dto/filter-appointments.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { GetSlotsDto } from './dto/get-slots.dto';
import { SearchBusinessesDto } from './dto/search-businesses.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

const BUSINESSES_PAGE_SIZE = 12;
const BOOKING_MAX_DAYS_AHEAD = 60;

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
  ) {}

  async getCustomer(id: string, actorId: string) {
    await this.assertOwnCustomer(id, actorId);

    const customer = await this.prisma.customers.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        createdAt: true,
        user: { select: { email: true } },
      },
    });

    return {
      id: customer.id,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.user.email,
      phone: customer.phone,
      createdAt: customer.createdAt,
    };
  }

  async updateCustomer(id: string, actorId: string, dto: UpdateCustomerDto) {
    await this.assertOwnCustomer(id, actorId);

    if (dto.email !== undefined || dto.password !== undefined) {
      const user = await this.prisma.users.findUniqueOrThrow({
        where: { id: actorId },
        select: { passwordHash: true },
      });
      const isMatch = await this.passwordService.compare(
        dto.currentPassword!,
        user.passwordHash,
      );
      if (!isMatch) {
        throw new UnprocessableEntityException({
          message: 'Validation failed',
          errors: { currentPassword: 'Current password is incorrect.' },
        });
      }
    }

    const passwordHash =
      dto.password !== undefined
        ? await this.passwordService.hash(dto.password)
        : undefined;

    try {
      await this.prisma.$transaction(
        async (tx) => {
          if (dto.email !== undefined) {
            const emailTaken = await tx.users.findFirst({
              where: { email: dto.email.toLowerCase(), id: { not: actorId } },
              select: { id: true },
            });
            if (emailTaken) {
              throw new ConflictException('Email already in use');
            }
          }

          if (dto.phone !== undefined) {
            const phoneTaken = await tx.customers.findFirst({
              where: { phone: dto.phone, id: { not: id } },
              select: { id: true },
            });
            if (phoneTaken) {
              throw new ConflictException('Phone number already in use');
            }
          }

          await tx.users.update({
            where: { id: actorId },
            data: {
              email: dto.email?.toLowerCase(),
              passwordHash,
            },
          });
          await tx.customers.update({
            where: { id },
            data: {
              firstName: dto.firstName,
              lastName: dto.lastName,
              phone: dto.phone,
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2034' || error.code === 'P2002')
      ) {
        throw new ConflictException('Email or phone number already in use');
      }
      throw error;
    }

    return this.getCustomer(id, actorId);
  }

  async getAppointments(
    id: string,
    actorId: string,
    filterDto: FilterAppointmentsDto,
  ) {
    await this.assertOwnCustomer(id, actorId);

    const isPast = filterDto.tab === 'past';

    return this.prisma.appointments.findMany({
      where: {
        customerId: id,
        status: isPast
          ? AppointmentStatus.COMPLETED
          : { in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED] },
      },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        price: true,
        status: true,
        service: { select: { id: true, name: true, durationMinutes: true } },
        business: { select: { id: true, businessName: true, address: true } },
      },
      orderBy: { startsAt: isPast ? 'desc' : 'asc' },
    });
  }

  async cancelAppointment(id: string, actorId: string, appointmentId: string) {
    await this.assertOwnCustomer(id, actorId);

    const appointment = await this.prisma.appointments.findFirst({
      where: { id: appointmentId, customerId: id },
      select: { status: true },
    });
    if (!appointment) throw new NotFoundException('Appointment not found');
    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw new ConflictException(
        'Completed appointments cannot be cancelled. Please contact the business.',
      );
    }

    await this.prisma.appointments.delete({ where: { id: appointmentId } });

    return { message: 'Appointment cancelled successfully' };
  }

  async searchBusinesses(searchDto: SearchBusinessesDto) {
    const page = searchDto.page ?? 1;
    const where: Prisma.BusinessesWhereInput = {
      businessCategory: searchDto.category,
      businessName: searchDto.search
        ? { contains: searchDto.search, mode: 'insensitive' }
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.businesses.findMany({
        where,
        select: {
          id: true,
          businessName: true,
          businessCategory: true,
          description: true,
          address: true,
        },
        orderBy: { businessName: 'asc' },
        skip: (page - 1) * BUSINESSES_PAGE_SIZE,
        take: BUSINESSES_PAGE_SIZE,
      }),
      this.prisma.businesses.count({ where }),
    ]);

    return {
      items,
      page,
      totalPages: Math.ceil(total / BUSINESSES_PAGE_SIZE),
    };
  }

  async getBusiness(businessId: string) {
    const business = await this.prisma.businesses.findUnique({
      where: { id: businessId },
      select: {
        id: true,
        businessName: true,
        businessCategory: true,
        description: true,
        address: true,
        phone: true,
        secondaryPhone: true,
        services: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            description: true,
            durationMinutes: true,
            price: true,
          },
          orderBy: { name: 'asc' },
        },
        availability: {
          select: { dayOfWeek: true, startTime: true, endTime: true },
          orderBy: { dayOfWeek: 'asc' },
        },
      },
    });
    if (!business) throw new NotFoundException('Business not found');

    return business;
  }

  async getSlots(businessId: string, slotsDto: GetSlotsDto) {
    const service = await this.prisma.services.findFirst({
      where: { id: slotsDto.serviceId, businessId, isActive: true },
      select: { durationMinutes: true },
    });
    if (!service) throw new NotFoundException('Service not found');

    return this.getFreeSlots(
      this.prisma,
      businessId,
      service.durationMinutes,
      slotsDto.date,
      'date',
    );
  }

  async bookAppointment(
    id: string,
    actorId: string,
    dto: CreateAppointmentDto,
  ) {
    await this.assertOwnCustomer(id, actorId);

    const service = await this.prisma.services.findFirst({
      where: { id: dto.serviceId, isActive: true },
      select: { businessId: true, durationMinutes: true, price: true },
    });
    if (!service) throw new NotFoundException('Service not found');

    const startsAt = new Date(dto.startsAt);
    const date = formatInTimeZone(startsAt, APP_TIMEZONE, 'yyyy-MM-dd');

    try {
      // Serializable so two customers can't book the same slot at the same moment.
      return await this.prisma.$transaction(
        async (tx) => {
          const slots = await this.getFreeSlots(
            tx,
            service.businessId,
            service.durationMinutes,
            date,
            'startsAt',
          );
          if (!slots.some((slot) => slot.getTime() === startsAt.getTime())) {
            throw new ConflictException('This time is no longer available');
          }

          const endsAt = addMinutes(startsAt, service.durationMinutes);
          const overlapping = await tx.appointments.findFirst({
            where: {
              customerId: id,
              status: {
                in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
              },
              startsAt: { lt: endsAt },
              endsAt: { gt: startsAt },
            },
            select: { id: true },
          });
          if (overlapping) {
            throw new ConflictException(
              'You already have an appointment at this time',
            );
          }

          return tx.appointments.create({
            data: {
              customerId: id,
              businessId: service.businessId,
              serviceId: dto.serviceId,
              price: service.price,
              startsAt,
              endsAt,
            },
            select: {
              id: true,
              startsAt: true,
              endsAt: true,
              price: true,
              status: true,
              service: {
                select: { id: true, name: true, durationMinutes: true },
              },
              business: {
                select: { id: true, businessName: true, address: true },
              },
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException('This time is no longer available');
      }
      throw error;
    }
  }

  private async getFreeSlots(
    db: Prisma.TransactionClient,
    businessId: string,
    durationMinutes: number,
    date: string,
    errorField: 'date' | 'startsAt',
  ) {
    // Dates are compared as Amman calendar days ("YYYY-MM-DD" strings).
    const today = formatInTimeZone(new Date(), APP_TIMEZONE, 'yyyy-MM-dd');
    const lastDay = addDays(
      new Date(`${today}T00:00:00Z`),
      BOOKING_MAX_DAYS_AHEAD,
    )
      .toISOString()
      .slice(0, 10);
    if (date < today || date > lastDay) {
      throw new UnprocessableEntityException({
        message: 'Validation failed',
        errors: {
          [errorField]: `Date must be between today and ${BOOKING_MAX_DAYS_AHEAD} days ahead.`,
        },
      });
    }

    const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
    const hours = await db.availabilities.findUnique({
      where: { businessId_dayOfWeek: { businessId, dayOfWeek } },
      select: { startTime: true, endTime: true },
    });
    if (!hours) return [];

    const opensAt = fromZonedTime(`${date}T${hours.startTime}`, APP_TIMEZONE);
    const closesAt = fromZonedTime(`${date}T${hours.endTime}`, APP_TIMEZONE);

    const booked = await db.appointments.findMany({
      where: {
        businessId,
        status: {
          in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
        },
        startsAt: { lt: closesAt },
        endsAt: { gt: opensAt },
      },
      select: { startsAt: true, endsAt: true },
    });

    const now = new Date();
    const slots: Date[] = [];
    for (
      let start = opensAt;
      addMinutes(start, durationMinutes) <= closesAt;
      start = addMinutes(start, durationMinutes)
    ) {
      const end = addMinutes(start, durationMinutes);
      const isTaken = booked.some((a) => a.startsAt < end && a.endsAt > start);
      if (start > now && !isTaken) slots.push(start);
    }

    return slots;
  }

  private async assertOwnCustomer(id: string, actorId: string) {
    const customer = await this.prisma.customers.findUnique({
      where: { id },
      select: { userId: true },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    if (customer.userId !== actorId) {
      throw new ForbiddenException('You can only access your own account');
    }
  }
}
