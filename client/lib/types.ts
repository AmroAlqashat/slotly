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
