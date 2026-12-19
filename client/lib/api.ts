const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
  }
}

function request(path: string, options: RequestInit) {
  return fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
}

const NO_REFRESH = ['/auth/login', '/auth/refresh'];

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let res = await request(path, options);

  if (res.status === 401 && !NO_REFRESH.includes(path)) {
    const refreshed = await request('/auth/refresh', { method: 'POST' });
    if (refreshed.ok) res = await request(path, options);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(
      res.status,
      body.message ?? 'Something went wrong',
      body.errors,
    );
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}
