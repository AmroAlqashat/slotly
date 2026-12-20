import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/api';

export function setFormErrors<T extends FieldValues>(
  error: Error,
  setError: UseFormSetError<T>,
) {
  if (error instanceof ApiError && error.errors) {
    for (const [field, message] of Object.entries(error.errors)) {
      setError(field as Path<T>, { message });
    }
    return;
  }
  setError('root', {
    message:
      error instanceof ApiError ? error.message : 'Could not reach the server.',
  });
}
