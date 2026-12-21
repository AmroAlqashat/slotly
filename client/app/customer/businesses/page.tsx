'use client';

import Link from 'next/link';
import { MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { businessCategories, categoryLabel } from '@/lib/categories';
import { EmptyState } from '@/components/empty-state';
import { api } from '@/lib/api';
import type { BusinessList } from '@/lib/types';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

type Filters = { search: string; category: string };

export default function BusinessesPage() {
  const [filters, setFilters] = useState<Filters>({ search: '', category: '' });
  const [page, setPage] = useState(1);
  const { register, handleSubmit } = useForm<Filters>({
    defaultValues: { search: '', category: '' },
  });

  const { data, isError, isPending, isPlaceholderData, refetch } = useQuery({
    queryKey: ['businesses', filters, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.category) params.set('category', filters.category);
      params.set('page', String(page));
      return api<BusinessList>(`/customers/businesses?${params}`);
    },
    placeholderData: keepPreviousData,
  });

  const businessesList = data?.items ?? [];

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Browse businesses</h1>
        <p className="mt-1 text-muted-foreground">
          Find a place and book your next appointment.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((data) => {
          setFilters(data);
          setPage(1);
        })}
        className="mb-8 flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name…"
            className="pl-9"
            {...register('search')}
          />
        </div>
        <NativeSelect {...register('category')}>
          <NativeSelectOption value="">All categories</NativeSelectOption>
          {businessCategories.map((category) => (
            <NativeSelectOption key={category.value} value={category.value}>
              {category.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit">Search</Button>
      </form>

      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse rounded-xl bg-muted"
            />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load businesses"
          description="Something went wrong. Please try again."
        >
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyState>
      ) : businessesList.length === 0 ? (
        <EmptyState
          title="No businesses found"
          description="Try a different name or category."
        />
      ) : (
        <div
          className={cn(
            'grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3',
            isPlaceholderData && 'opacity-60',
          )}
        >
          {businessesList.map((business) => (
            <Link
              key={business.id}
              href={`/customer/businesses/${business.id}`}
            >
              <Card className="h-full transition-colors hover:bg-muted/50">
                <CardHeader>
                  <p className="text-xs font-medium text-muted-foreground">
                    {categoryLabel(business.businessCategory)}
                  </p>
                  <CardTitle>{business.businessName}</CardTitle>
                  {business.description && (
                    <CardDescription className="line-clamp-2">
                      {business.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="mt-auto">
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="size-4 shrink-0" />
                    {business.address}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(page - 1)}
            disabled={isPlaceholderData || page <= 1}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.page} of {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(page + 1)}
            disabled={isPlaceholderData || page >= data.totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </main>
  );
}
