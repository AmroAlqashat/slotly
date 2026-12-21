import { z } from 'zod';

export const PHONE_REGEX = /^\+[1-9]\d{7,14}$/;
export const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const nameField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .min(2, `${label} must be at least 2 characters long.`)
    .max(200, `${label} cannot exceed 200 characters.`);

export const emailField = z
  .string()
  .trim()
  .min(1, 'Email is required.')
  .max(200, 'Email cannot exceed 200 characters.')
  .pipe(z.email('Email must be a valid email address.'));

export const phoneField = z
  .string()
  .trim()
  .min(1, 'Phone is required.')
  .regex(
    PHONE_REGEX,
    'Phone must be in international format, e.g. +962791234567.',
  );

export const newPasswordField = z
  .string()
  .min(1, 'Password is required.')
  .max(128, 'Password cannot exceed 128 characters.')
  .regex(
    /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/,
    'Password must be at least 8 characters and include 1 uppercase letter, 1 number, and 1 symbol.',
  );

export const confirmPasswordField = z
  .string()
  .min(1, 'Confirm password is required.');

export const textField = (label: string, min: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .min(min, `${label} must be at least ${min} characters long.`)
    .max(200, `${label} cannot exceed 200 characters.`);

export const timeField = (label: string) =>
  z
    .string()
    .min(1, `${label} is required.`)
    .regex(TIME_REGEX, `${label} must be in HH:mm format.`);

export const secondaryPhoneField = z
  .string()
  .trim()
  .refine(
    (value) => value === '' || PHONE_REGEX.test(value),
    'Secondary phone must be in international format, e.g. +962791234567.',
  );
