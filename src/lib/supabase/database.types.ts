export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      friendships: {
        Row: {
          addressee_id: string;
          created_at: string;
          requester_id: string;
          responded_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          addressee_id: string;
          created_at?: string;
          requester_id: string;
          responded_at?: string | null;
          status?: string;
        };
        Update: {
          addressee_id?: string;
          created_at?: string;
          requester_id?: string;
          responded_at?: string | null;
          status?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string | null;
          id: string;
          tutorials_seen: string[];
          username: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id: string;
          tutorials_seen?: string[];
          username: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          tutorials_seen?: string[];
          username?: string;
        };
        Relationships: [];
      };
      progress: {
        Row: {
          assisted: boolean;
          board: Json | null;
          completed_at: string | null;
          duration_seconds: number | null;
          puzzle_id: number;
          ranked: boolean;
          started_at: string | null;
          status: string;
          updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assisted?: boolean;
          board?: Json | null;
          completed_at?: string | null;
          duration_seconds?: number | null;
          puzzle_id: number;
          ranked?: boolean;
          started_at?: string | null;
          status?: string;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          assisted?: boolean;
          board?: Json | null;
          completed_at?: string | null;
          duration_seconds?: number | null;
          puzzle_id?: number;
          ranked?: boolean;
          started_at?: string | null;
          status?: string;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'progress_puzzle_id_fkey';
            columns: ['puzzle_id'];
            isOneToOne: false;
            referencedRelation: 'puzzles';
            referencedColumns: ['id'];
          },
        ];
      };
      puzzles: {
        Row: {
          data: NonNullable<Json>;
          difficulty: string | null;
          game: string;
          id: number;
          play_date: string;
          solution: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          data: NonNullable<Json>;
          difficulty?: string | null;
          game: string;
          id?: never;
          play_date: string;
          solution: NonNullable<Json>;
        };
        Update: {
          data?: NonNullable<Json>;
          difficulty?: string | null;
          game?: string;
          id?: never;
          play_date?: string;
          solution?: NonNullable<Json>;
        };
        Relationships: [];
      };
      stats: {
        Row: {
          best_seconds: number | null;
          current_streak: number;
          game: string;
          last_solved_date: string | null;
          longest_streak: number;
          total_solved: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          best_seconds?: number | null;
          current_streak?: number;
          game: string;
          last_solved_date?: string | null;
          longest_streak?: number;
          total_solved?: number;
          user_id: string;
        };
        Update: {
          best_seconds?: number | null;
          current_streak?: number;
          game?: string;
          last_solved_date?: string | null;
          longest_streak?: number;
          total_solved?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean;
          current_period_end: string | null;
          price_id: string | null;
          status: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cancel_at_period_end?: boolean;
          current_period_end?: string | null;
          price_id?: string | null;
          status?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          cancel_at_period_end?: boolean;
          current_period_end?: string | null;
          price_id?: string | null;
          status?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      friend_leaderboard: {
        Args: { p_date: string; p_game: string };
        Returns: {
          seconds: number;
          user_id: string;
          username: string;
        }[];
      };
      record_solve: {
        Args: {
          p_assisted: boolean;
          p_daily: boolean;
          p_puzzle_id: number;
          p_ranked: boolean;
          p_seconds: number;
          p_user_id: string;
        };
        Returns: {
          best_seconds: number | null;
          current_streak: number;
          game: string;
          last_solved_date: string | null;
          longest_streak: number;
          total_solved: number;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'stats';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      start_puzzle: { Args: { p_puzzle_id: number; p_user_id: string }; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
