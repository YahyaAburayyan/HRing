import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";

/**
 * Subscribe to Postgres changes on a table and invalidate a TanStack Query key
 * when any INSERT/UPDATE/DELETE lands.
 *
 * No-op if Supabase Realtime isn't reachable (RLS not set up, network blocked) —
 * existing polling and manual refresh remain the safety net.
 *
 * Requires the table to be in Supabase's `supabase_realtime` publication and to
 * have RLS policies that let the current user read the rows (otherwise the
 * change events arrive empty and we still re-fetch, which is fine).
 */
export function useRealtimeInvalidation(
  table: string,
  invalidateKey: readonly unknown[],
  schema: string = "public",
) {
  const queryClient = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel(`rt-${table}-${invalidateKey.join("-")}`)
      .on(
        "postgres_changes",
        { event: "*", schema, table },
        () => {
          void queryClient.invalidateQueries({ queryKey: invalidateKey });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, schema, JSON.stringify(invalidateKey)]);
}
