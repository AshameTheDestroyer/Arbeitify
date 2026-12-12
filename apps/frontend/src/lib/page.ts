"use client";

import { useEffect, useRef } from "react";
import { api } from "@/lib/api";

export type PageInfo = {
    next_cursor: string | null;
    has_more: boolean;
};

export type Paged<K extends string, T> = { page: PageInfo } & Record<K, T[]>;

export function emptyPageInfo(): PageInfo {
    return { next_cursor: null, has_more: false };
}

export function withPageQuery(
    path: string,
    params: Record<string, string | number | string[] | undefined | null> = {},
): string {
    const url = new URL(path, "http://local.invalid");
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === "") continue;
        if (Array.isArray(value)) {
            for (const item of value) url.searchParams.append(key, item);
            continue;
        }
        url.searchParams.set(key, String(value));
    }
    const query = url.searchParams.toString();
    return query ? `${url.pathname}?${query}` : url.pathname;
}

export function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
    return mergeByKey(existing, incoming, (item) => item.id);
}

export function mergeByKey<T>(existing: T[], incoming: T[], keyOf: (item: T) => string): T[] {
    if (!existing.length) return incoming;
    const map = new Map(existing.map((item) => [keyOf(item), item]));
    for (const item of incoming) map.set(keyOf(item), item);
    return [...map.values()];
}

export async function fetchAllPages<T>(
    path: string,
    key: string,
    params: Record<string, string | number | string[] | undefined | null> = {},
    pageLimit = 100,
): Promise<T[]> {
    const items: T[] = [];
    let cursor: string | undefined;
    for (;;) {
        const res = await api<Paged<string, T>>(withPageQuery(path, { ...params, cursor, limit: pageLimit }));
        items.push(...((res as Record<string, unknown>)[key] as T[]));
        if (!res.page.has_more || !res.page.next_cursor) break;
        cursor = res.page.next_cursor;
    }
    return items;
}

export function useInfiniteSentinel(onLoadMore: () => void, enabled: boolean) {
    const ref = useRef<HTMLDivElement | null>(null);
    const loadingRef = useRef(false);

    useEffect(() => {
        if (!enabled) return;
        const node = ref.current;
        if (!node) return;
        const observer = new IntersectionObserver(
            (entries) => {
                const hit = entries.some((entry) => entry.isIntersecting);
                if (!hit || loadingRef.current) return;
                loadingRef.current = true;
                Promise.resolve(onLoadMore()).finally(() => {
                    loadingRef.current = false;
                });
            },
            { root: null, rootMargin: "120px", threshold: 0 },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [enabled, onLoadMore]);

    return ref;
}
