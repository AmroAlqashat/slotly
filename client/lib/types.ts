export type Me = {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'BUSINESS';
  customerId: string | null;
  businessId: string | null;
};
