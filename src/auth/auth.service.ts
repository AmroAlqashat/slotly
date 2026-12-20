import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, Prisma } from '../generated/prisma/client';
import { createHash, randomBytes } from 'crypto';
import { buildWeeklyAvailability } from '../common/helper/build-weekly-availabilty';
import { PasswordService } from '../common/services/password.service';
import { PrismaService } from '../prisma/prisma.service';
import { BusinessSignupDto } from './dto/business-signup.dto';
import { CustomerSignupDto } from './dto/customer-signup.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly passwordService: PasswordService,
  ) {}

  async createCustomer(customerSignupDto: CustomerSignupDto) {
    const { firstName, lastName, email, phone, password } = customerSignupDto;
    const lowerEmail = email.trim().toLowerCase();

    const hashedPassword = await this.passwordService.hash(password);

    try {
      const user = await this.prisma.$transaction(
        async (tx) => {
          const emailTaken = await tx.users.findUnique({
            where: { email: lowerEmail },
            select: { id: true },
          });
          if (emailTaken) {
            throw new ConflictException('Email already in use');
          }

          const phoneTaken = await tx.customers.findUnique({
            where: { phone },
            select: { id: true },
          });
          if (phoneTaken) {
            throw new ConflictException('Phone number already in use');
          }

          return tx.users.create({
            data: {
              email: lowerEmail,
              passwordHash: hashedPassword,
              role: UserRole.CUSTOMER,
              customer: { create: { firstName, lastName, phone } },
            },
            select: {
              id: true,
              email: true,
              role: true,
              createdAt: true,
              customer: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
            },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      return { user, message: 'Customer created successfully' };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === 'P2034' || error.code === 'P2002')
      ) {
        throw new ConflictException('Email or phone number already in use');
      }
      throw error;
    }
  }

  async createBusiness(businessSignupDto: BusinessSignupDto) {
    const {
      ownerFirstName,
      ownerLastName,
      email,
      password,
      businessName,
      businessCategory,
      description,
      address,
      phone,
      secondaryPhone,
      openingTime,
      closingTime,
    } = businessSignupDto;

    const lowerEmail = email.trim().toLowerCase();

    if (openingTime >= closingTime) {
      throw new BadRequestException('Closing time must be after opening time');
    }

    try {
      const hashedPassword = await this.passwordService.hash(password);

      const result = await this.prisma.$transaction(async (tx) => {
        const user = await tx.users.create({
          data: {
            email: lowerEmail,
            passwordHash: hashedPassword,
            role: UserRole.BUSINESS,
            business: {
              create: {
                ownerFirstName,
                ownerLastName,
                businessName,
                businessCategory,
                address,
                description,
                phone,
                secondaryPhone,
              },
            },
          },
          select: {
            id: true,
            email: true,
            role: true,
            createdAt: true,
            business: {
              select: {
                id: true,
                ownerFirstName: true,
                ownerLastName: true,
                businessName: true,
                businessCategory: true,
                address: true,
                description: true,
                phone: true,
                secondaryPhone: true,
              },
            },
          },
        });

        await tx.availabilities.createMany({
          data: buildWeeklyAvailability(
            user.business!.id,
            openingTime,
            closingTime,
          ),
        });

        return { user, message: 'Business created successfully' };
      });

      return result;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email already in use');
      }
      throw error;
    }
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;
    const lowerEmail = email.trim().toLowerCase();

    const user = await this.prisma.users.findUnique({
      where: { email: lowerEmail },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isMatch = await this.passwordService.compare(
      password,
      user.passwordHash,
    );

    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.issueTokens(user.id);
  }

  async me(userId: string) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        customer: { select: { id: true } },
        business: { select: { id: true } },
      },
    });
    if (!user) throw new UnauthorizedException('Please log in first');

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      customerId: user.customer?.id ?? null,
      businessId: user.business?.id ?? null,
    };
  }

  async refresh(refreshToken: string | undefined) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    const user = await this.prisma.users.findUnique({
      where: { refreshTokenHash: this.hashToken(refreshToken) },
      select: { id: true, refreshTokenExpiresAt: true },
    });

    if (
      !user ||
      !user.refreshTokenExpiresAt ||
      user.refreshTokenExpiresAt < new Date()
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    return this.issueTokens(user.id);
  }

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;

    await this.prisma.users.updateMany({
      where: { refreshTokenHash: this.hashToken(refreshToken) },
      data: { refreshTokenHash: null, refreshTokenExpiresAt: null },
    });
  }

  private async issueTokens(userId: string) {
    const accessToken = await this.jwtService.signAsync({ sub: userId });
    const accessTokenExpiresAt = new Date(
      Date.now() +
        this.configService.get<number>('JWT_ACCESS_EXPIRES_MINUTES')! *
          60 *
          1000,
    );

    const refreshToken = randomBytes(32).toString('hex');
    const refreshTokenHash = this.hashToken(refreshToken);
    const refreshTokenExpiresAt = new Date(
      Date.now() +
        this.configService.get<number>('REFRESH_TOKEN_EXPIRES_DAYS')! *
          24 *
          60 *
          60 *
          1000,
    );

    // Overwriting the hash invalidates the previous refresh token.
    await this.prisma.users.update({
      where: { id: userId },
      data: { refreshTokenHash, refreshTokenExpiresAt },
    });

    return {
      accessToken,
      accessTokenExpiresAt,
      refreshToken,
      refreshTokenExpiresAt,
    };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
}
