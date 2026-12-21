export type Me = {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'BUSINESS';
  customerId: string | null;
  businessId: string | null;
};

export type Business = {
  id: string;
  businessName: string;
  businessCategory:
    | 'HAIR_AND_BEAUTY'
    | 'HEALTH_AND_WELLNESS'
    | 'FITNESS_AND_TRAINING'
    | 'CONSULTING'
    | 'AUTO_SERVICES';
  description: string | null;
  address: string;
};

export type BusinessList = {
  items: Business[];
  page: number;
  totalPages: number;
};

export type service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: string;
};

export type availability = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

export type BussinessDetails = Business & {
  phone: string;
  secondaryPhone: string | null;
  services: service[];
  availability: availability[];
};

export type Appointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  price: string;
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED';
  service: { id: string; name: string; durationMinutes: number };
  business: { id: string; businessName: string; address: string };
};

export type CustomerProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  createdAt: string;
};

export type BusinessAppointment = Omit<Appointment, 'business'> & {
  customer: { id: string; firstName: string; lastName: string; phone: string };
};

export type BusinessService = service & { isActive: boolean };

export type BusinessProfile = {
  id: string;
  ownerFirstName: string;
  ownerLastName: string;
  businessName: string;
  businessCategory: Business['businessCategory'];
  description: string;
  address: string;
  phone: string;
  secondaryPhone: string | null;
  email: string;
  createdAt: string;
};
