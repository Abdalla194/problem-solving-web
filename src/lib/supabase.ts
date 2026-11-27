import { createClient } from "@supabase/supabase-js";

type Database = {
  public: {
    Tables: {
      daily_submissions: {
        Row: {
          id: number;
          member_id: string;
          problem_name: string;
          submission_date: string;
          submitted_at: string;
        };
        Insert: {
          id?: never;
          member_id: string;
          problem_name: string;
          submission_date: string;
          submitted_at: string;
        };
        Update: {
          id?: never;
          member_id?: string;
          problem_name?: string;
          submission_date?: string;
          submitted_at?: string;
        };
        Relationships: [];
      };
      request_rate_limits: {
        Row: {
          identifier_hash: string;
          window_started_at: string;
          hit_count: number;
        };
        Insert: {
          identifier_hash: string;
          window_started_at: string;
          hit_count?: number;
        };
        Update: {
          identifier_hash?: string;
          window_started_at?: string;
          hit_count?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_community_stats: {
        Args: Record<string, never>;
        Returns: {
          activeDays: string[];
          activeToday: number;
          problemsSolved: number;
          today: string;
        };
      };
      consume_rate_limit: {
        Args: {
          p_identifier_hash: string;
          p_limit: number;
          p_window_seconds: number;
        };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let client: ReturnType<typeof createClient<Database>> | undefined;

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.");
  }
  if (!client) {
    client = createClient<Database>(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return client;
}
