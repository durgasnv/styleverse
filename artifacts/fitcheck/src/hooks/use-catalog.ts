import { useListProducts, useListHubs, useListChallenges } from '@workspace/api-client-react';
import type { Product, StyleHub, Challenge } from '../data/mock-data';

export function useProducts() {
  const { data, isLoading, error, refetch } = useListProducts();
  return { products: (data ?? []) as Product[], isLoading, error, refetch };
}

export function useHubs() {
  const { data, isLoading, error, refetch } = useListHubs();
  return { hubs: (data ?? []) as StyleHub[], isLoading, error, refetch };
}

export function useChallenges() {
  const { data, isLoading, error, refetch } = useListChallenges();
  return { challenges: (data ?? []) as Challenge[], isLoading, error, refetch };
}

export function useChallenge(id: string | undefined) {
  const { challenges, isLoading, error, refetch } = useChallenges();
  const challenge = challenges.find((c) => c.id === id);
  return { challenge, isLoading, error, refetch };
}
