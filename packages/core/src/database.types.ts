export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  canva: {
    Tables: {
      assets: {
        Row: {
          created_at: string;
          file_name: string;
          id: string;
          mime_type: string;
          size_bytes: number;
          source_site: string | null;
          source_url: string | null;
          trashed_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          file_name: string;
          id?: string;
          mime_type: string;
          size_bytes: number;
          source_site?: string | null;
          source_url?: string | null;
          trashed_at?: string | null;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number;
          source_site?: string | null;
          source_url?: string | null;
          trashed_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      designs: {
        Row: {
          created_at: string;
          design_type: string;
          document: NonNullable<Json>;
          folder_id: string | null;
          height: number;
          id: string;
          source_template_id: string | null;
          starred_at: string | null;
          tags: string[];
          thumbnail: string | null;
          title: string;
          trashed_at: string | null;
          updated_at: string;
          user_id: string;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          design_type: string;
          document: NonNullable<Json>;
          folder_id?: string | null;
          height: number;
          id?: string;
          source_template_id?: string | null;
          starred_at?: string | null;
          tags?: string[];
          thumbnail?: string | null;
          title: string;
          trashed_at?: string | null;
          updated_at?: string;
          user_id?: string;
          width: number;
        };
        Update: {
          created_at?: string;
          design_type?: string;
          document?: NonNullable<Json>;
          folder_id?: string | null;
          height?: number;
          id?: string;
          source_template_id?: string | null;
          starred_at?: string | null;
          tags?: string[];
          thumbnail?: string | null;
          title?: string;
          trashed_at?: string | null;
          updated_at?: string;
          user_id?: string;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: "designs_folder_id_fkey";
            columns: ["folder_id"];
            isOneToOne: false;
            referencedRelation: "folders";
            referencedColumns: ["id"];
          },
        ];
      };
      folders: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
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
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  cms: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          app: string;
          at: string;
          id: number;
          key: string;
          new_value: Json | null;
          old_value: Json | null;
          page: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          app: string;
          at?: string;
          id?: never;
          key: string;
          new_value?: Json | null;
          old_value?: Json | null;
          page: string;
        };
        Update: {
          action?: string;
          actor?: string | null;
          app?: string;
          at?: string;
          id?: never;
          key?: string;
          new_value?: Json | null;
          old_value?: Json | null;
          page?: string;
        };
        Relationships: [];
      };
      drafts: {
        Row: {
          app: string;
          key: string;
          kind: string;
          page: string;
          updated_at: string;
          updated_by: string | null;
          value: Json | null;
        };
        ComputedFields: never;
        Insert: {
          app: string;
          key: string;
          kind: string;
          page: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json | null;
        };
        Update: {
          app?: string;
          key?: string;
          kind?: string;
          page?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json | null;
        };
        Relationships: [];
      };
      entries: {
        Row: {
          app: string;
          key: string;
          kind: string;
          page: string;
          updated_at: string;
          updated_by: string | null;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          app: string;
          key: string;
          kind: string;
          page: string;
          updated_at?: string;
          updated_by?: string | null;
          value: NonNullable<Json>;
        };
        Update: {
          app?: string;
          key?: string;
          kind?: string;
          page?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      releases: {
        Row: {
          actor: string | null;
          app: string;
          at: string;
          id: number;
          kind: string;
          page: string;
          rollback_of: number | null;
          snapshot: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          actor?: string | null;
          app: string;
          at?: string;
          id?: never;
          kind: string;
          page: string;
          rollback_of?: number | null;
          snapshot: NonNullable<Json>;
        };
        Update: {
          actor?: string | null;
          app?: string;
          at?: string;
          id?: never;
          kind?: string;
          page?: string;
          rollback_of?: number | null;
          snapshot?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "releases_rollback_of_fkey";
            columns: ["rollback_of"];
            isOneToOne: false;
            referencedRelation: "releases";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_role: { Args: Record<PropertyKey, never>; Returns: string };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      publish_page: { Args: { app: string; page: string }; Returns: number };
      restore_release: { Args: { id: number }; Returns: number };
      valid_value: { Args: { kind: string; value: Json }; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  commerce: {
    Tables: {
      order_events: {
        Row: {
          actor_id: string | null;
          created_at: string;
          from_status: string | null;
          id: number;
          note: string | null;
          order_id: string;
          to_status: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          from_status?: string | null;
          id?: never;
          note?: string | null;
          order_id: string;
          to_status: string;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          from_status?: string | null;
          id?: never;
          note?: string | null;
          order_id?: string;
          to_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_messages: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          order_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          body: string;
          created_at?: string;
          id?: string;
          order_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          order_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_messages_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          amount_satang: number;
          buyer_id: string;
          created_at: string;
          delivered_at: string | null;
          delivery_days: number;
          due_at: string | null;
          fee_satang: number;
          id: string;
          payment_note: string | null;
          payment_reported_at: string | null;
          requirements: string;
          seller_id: string;
          service_id: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_satang: number;
          buyer_id: string;
          created_at?: string;
          delivered_at?: string | null;
          delivery_days: number;
          due_at?: string | null;
          fee_satang: number;
          id?: string;
          payment_note?: string | null;
          payment_reported_at?: string | null;
          requirements: string;
          seller_id: string;
          service_id?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          amount_satang?: number;
          buyer_id?: string;
          created_at?: string;
          delivered_at?: string | null;
          delivery_days?: number;
          due_at?: string | null;
          fee_satang?: number;
          id?: string;
          payment_note?: string | null;
          payment_reported_at?: string | null;
          requirements?: string;
          seller_id?: string;
          service_id?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "service_cards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      payout_accounts: {
        Row: {
          account_name: string;
          promptpay_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_name: string;
          promptpay_id: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          account_name?: string;
          promptpay_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          bio: string | null;
          created_at: string;
          display_name: string;
          headline: string | null;
          skills: string[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string | null;
          created_at?: string;
          display_name: string;
          headline?: string | null;
          skills?: string[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          headline?: string | null;
          skills?: string[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          body: string | null;
          buyer_id: string;
          created_at: string;
          order_id: string;
          rating: number;
          seller_id: string;
          service_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          buyer_id: string;
          created_at?: string;
          order_id: string;
          rating: number;
          seller_id: string;
          service_id?: string | null;
        };
        Update: {
          body?: string | null;
          buyer_id?: string;
          created_at?: string;
          order_id?: string;
          rating?: number;
          seller_id?: string;
          service_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: true;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "service_cards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      services: {
        Row: {
          category: string;
          created_at: string;
          delivery_days: number;
          description: string;
          id: string;
          price_satang: number;
          published: boolean;
          seller_id: string;
          tags: string[];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          delivery_days: number;
          description: string;
          id?: string;
          price_satang: number;
          published?: boolean;
          seller_id?: string;
          tags?: string[];
          title: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          delivery_days?: number;
          description?: string;
          id?: string;
          price_satang?: number;
          published?: boolean;
          seller_id?: string;
          tags?: string[];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      service_cards: {
        Row: {
          category: string | null;
          created_at: string | null;
          delivery_days: number | null;
          description: string | null;
          id: string | null;
          price_satang: number | null;
          published: boolean | null;
          rating: number | null;
          review_count: number | null;
          seller_headline: string | null;
          seller_id: string | null;
          seller_name: string | null;
          tags: string[] | null;
          title: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      auto_release: { Args: Record<PropertyKey, never>; Returns: number };
      cancel_order: { Args: { note?: string; order_id: string }; Returns: undefined };
      confirm_payment: { Args: { order_id: string }; Returns: undefined };
      deliver_order: { Args: { note: string; order_id: string }; Returns: undefined };
      dispute_order: { Args: { order_id: string; reason: string }; Returns: undefined };
      fee_for: { Args: { amount: number }; Returns: number };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      leave_review: {
        Args: { body?: string; order_id: string; rating: number };
        Returns: undefined;
      };
      payment_target: {
        Args: { order_id: string };
        Returns: {
          account_name: string;
          amount_satang: number;
          promptpay_id: string;
        }[];
      };
      place_order: { Args: { requirements: string; service: string }; Returns: string };
      release_order: { Args: { order_id: string }; Returns: undefined };
      report_payment: { Args: { note?: string; order_id: string }; Returns: undefined };
      resolve_dispute: {
        Args: { note?: string; order_id: string; outcome: string };
        Returns: undefined;
      };
      step: {
        Args: {
          allowed_from: string[];
          note?: string;
          order_id: string;
          side: string;
          to_status: string;
        };
        Returns: {
          amount_satang: number;
          buyer_id: string;
          created_at: string;
          delivered_at: string | null;
          delivery_days: number;
          due_at: string | null;
          fee_satang: number;
          id: string;
          payment_note: string | null;
          payment_reported_at: string | null;
          requirements: string;
          seller_id: string;
          service_id: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "orders";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  community: {
    Tables: {
      assets: {
        Row: {
          blocked_reason: string | null;
          bucket: string;
          created_at: string;
          file_name: string;
          id: string;
          kind: string;
          message_id: string | null;
          mime_type: string;
          object_path: string;
          owner_id: string;
          size_bytes: number;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_reason?: string | null;
          bucket: string;
          created_at?: string;
          file_name: string;
          id?: string;
          kind: string;
          message_id?: string | null;
          mime_type: string;
          object_path: string;
          owner_id?: string;
          size_bytes: number;
          status?: string;
        };
        Update: {
          blocked_reason?: string | null;
          bucket?: string;
          created_at?: string;
          file_name?: string;
          id?: string;
          kind?: string;
          message_id?: string | null;
          mime_type?: string;
          object_path?: string;
          owner_id?: string;
          size_bytes?: number;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assets_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "message_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assets_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          id: string;
          metadata: NonNullable<Json>;
          target_id: string | null;
          target_kind: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          metadata?: NonNullable<Json>;
          target_id?: string | null;
          target_kind?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          metadata?: NonNullable<Json>;
          target_id?: string | null;
          target_kind?: string | null;
        };
        Relationships: [];
      };
      blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      bookmark_collection_items: {
        Row: {
          collection_id: string;
          created_at: string;
          owner_id: string;
          target_id: string;
          target_kind: string;
        };
        ComputedFields: never;
        Insert: {
          collection_id: string;
          created_at?: string;
          owner_id?: string;
          target_id: string;
          target_kind: string;
        };
        Update: {
          collection_id?: string;
          created_at?: string;
          owner_id?: string;
          target_id?: string;
          target_kind?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookmark_collection_items_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "bookmark_collection_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookmark_collection_items_collection_id_fkey";
            columns: ["collection_id"];
            isOneToOne: false;
            referencedRelation: "bookmark_collections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookmark_collection_items_owner_id_target_kind_target_id_fkey";
            columns: ["owner_id", "target_kind", "target_id"];
            isOneToOne: false;
            referencedRelation: "bookmark_view";
            referencedColumns: ["user_id", "target_kind", "target_id"];
          },
          {
            foreignKeyName: "bookmark_collection_items_owner_id_target_kind_target_id_fkey";
            columns: ["owner_id", "target_kind", "target_id"];
            isOneToOne: false;
            referencedRelation: "bookmarks";
            referencedColumns: ["user_id", "target_kind", "target_id"];
          },
        ];
      };
      bookmark_collections: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          owner_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          owner_id?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bookmarks: {
        Row: {
          created_at: string;
          target_id: string;
          target_kind: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          target_id: string;
          target_kind: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          target_id?: string;
          target_kind?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      call_feedback: {
        Row: {
          channel_id: string;
          created_at: string;
          duration_sec: number | null;
          id: string;
          kind: string;
          rating: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          created_at?: string;
          duration_sec?: number | null;
          id?: string;
          kind: string;
          rating: number;
          user_id?: string;
        };
        Update: {
          channel_id?: string;
          created_at?: string;
          duration_sec?: number | null;
          id?: string;
          kind?: string;
          rating?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "call_feedback_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
        ];
      };
      call_logs: {
        Row: {
          answered_at: string | null;
          caller_id: string;
          channel_id: string;
          declined: string[];
          duration_sec: number | null;
          ended_at: string | null;
          invitees: string[];
          media: string;
          message_id: string;
          session_id: string;
          started_at: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          answered_at?: string | null;
          caller_id: string;
          channel_id: string;
          declined?: string[];
          duration_sec?: number | null;
          ended_at?: string | null;
          invitees?: string[];
          media?: string;
          message_id: string;
          session_id: string;
          started_at?: string;
          status?: string;
        };
        Update: {
          answered_at?: string | null;
          caller_id?: string;
          channel_id?: string;
          declined?: string[];
          duration_sec?: number | null;
          ended_at?: string | null;
          invitees?: string[];
          media?: string;
          message_id?: string;
          session_id?: string;
          started_at?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "call_logs_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: true;
            referencedRelation: "message_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "call_logs_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: true;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
        ];
      };
      channel_members: {
        Row: {
          channel_id: string;
          cleared_at: string | null;
          inbox_folder: string | null;
          inbox_pinned_at: string | null;
          joined_at: string;
          last_read_seq: number;
          marked_unread: boolean;
          muted: boolean;
          nickname: string | null;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          cleared_at?: string | null;
          inbox_folder?: string | null;
          inbox_pinned_at?: string | null;
          joined_at?: string;
          last_read_seq?: number;
          marked_unread?: boolean;
          muted?: boolean;
          nickname?: string | null;
          role?: string;
          user_id: string;
        };
        Update: {
          channel_id?: string;
          cleared_at?: string | null;
          inbox_folder?: string | null;
          inbox_pinned_at?: string | null;
          joined_at?: string;
          last_read_seq?: number;
          marked_unread?: boolean;
          muted?: boolean;
          nickname?: string | null;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channel_members_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
        ];
      };
      channels: {
        Row: {
          course_tag: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          dm_key: string | null;
          id: string;
          kind: string;
          max_seats: number;
          name: string | null;
        };
        ComputedFields: never;
        Insert: {
          course_tag?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          dm_key?: string | null;
          id?: string;
          kind: string;
          max_seats?: number;
          name?: string | null;
        };
        Update: {
          course_tag?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          dm_key?: string | null;
          id?: string;
          kind?: string;
          max_seats?: number;
          name?: string | null;
        };
        Relationships: [];
      };
      close_friends: {
        Row: {
          created_at: string;
          friend_id: string;
          owner_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          friend_id: string;
          owner_id: string;
        };
        Update: {
          created_at?: string;
          friend_id?: string;
          owner_id?: string;
        };
        Relationships: [];
      };
      follows: {
        Row: {
          created_at: string;
          followee_id: string;
          follower_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          followee_id: string;
          follower_id: string;
        };
        Update: {
          created_at?: string;
          followee_id?: string;
          follower_id?: string;
        };
        Relationships: [];
      };
      highlight_items: {
        Row: {
          highlight_id: string;
          position: number;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          highlight_id: string;
          position: number;
          story_id: string;
        };
        Update: {
          highlight_id?: string;
          position?: number;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "highlight_items_highlight_id_fkey";
            columns: ["highlight_id"];
            isOneToOne: false;
            referencedRelation: "highlight_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "highlight_items_highlight_id_fkey";
            columns: ["highlight_id"];
            isOneToOne: false;
            referencedRelation: "highlights";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "highlight_items_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "highlight_items_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "story_feed";
            referencedColumns: ["id"];
          },
        ];
      };
      highlights: {
        Row: {
          cover_story_id: string | null;
          created_at: string;
          id: string;
          owner_id: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cover_story_id?: string | null;
          created_at?: string;
          id?: string;
          owner_id: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          cover_story_id?: string | null;
          created_at?: string;
          id?: string;
          owner_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "highlights_cover_story_id_fkey";
            columns: ["cover_story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "highlights_cover_story_id_fkey";
            columns: ["cover_story_id"];
            isOneToOne: false;
            referencedRelation: "story_feed";
            referencedColumns: ["id"];
          },
        ];
      };
      meetings: {
        Row: {
          agenda: string | null;
          channel_id: string;
          created_at: string;
          created_by: string | null;
          ends_at: string;
          id: string;
          starts_at: string;
          status: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          agenda?: string | null;
          channel_id: string;
          created_at?: string;
          created_by?: string | null;
          ends_at: string;
          id?: string;
          starts_at: string;
          status?: string;
          title: string;
        };
        Update: {
          agenda?: string | null;
          channel_id?: string;
          created_at?: string;
          created_by?: string | null;
          ends_at?: string;
          id?: string;
          starts_at?: string;
          status?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meetings_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          author_id: string;
          channel_id: string;
          client_nonce: string;
          content: string | null;
          created_at: string;
          deleted_at: string | null;
          edited_at: string | null;
          embed_kind: string | null;
          embed_ref: string | null;
          forwarded: boolean;
          id: string;
          last_change: string;
          parent_id: string | null;
          pinned_at: string | null;
          pinned_by: string | null;
          reply_count: number;
          reply_to_id: string | null;
          seq: number;
          story_reply_emoji: string | null;
          story_reply_kind: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          channel_id: string;
          client_nonce: string;
          content?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          edited_at?: string | null;
          embed_kind?: string | null;
          embed_ref?: string | null;
          forwarded?: boolean;
          id?: string;
          last_change?: string;
          parent_id?: string | null;
          pinned_at?: string | null;
          pinned_by?: string | null;
          reply_count?: number;
          reply_to_id?: string | null;
          seq?: never;
          story_reply_emoji?: string | null;
          story_reply_kind?: string | null;
        };
        Update: {
          author_id?: string;
          channel_id?: string;
          client_nonce?: string;
          content?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          edited_at?: string | null;
          embed_kind?: string | null;
          embed_ref?: string | null;
          forwarded?: boolean;
          id?: string;
          last_change?: string;
          parent_id?: string | null;
          pinned_at?: string | null;
          pinned_by?: string | null;
          reply_count?: number;
          reply_to_id?: string | null;
          seq?: never;
          story_reply_emoji?: string | null;
          story_reply_kind?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "message_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey";
            columns: ["reply_to_id"];
            isOneToOne: false;
            referencedRelation: "message_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey";
            columns: ["reply_to_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
        ];
      };
      notes: {
        Row: {
          audience: string;
          created_at: string;
          expires_at: string;
          text: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          audience?: string;
          created_at?: string;
          expires_at?: string;
          text: string;
          user_id: string;
        };
        Update: {
          audience?: string;
          created_at?: string;
          expires_at?: string;
          text?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          comment_likes: boolean;
          comments: string;
          group_requests: boolean;
          likes: string;
          mentions: string;
          message_requests: boolean;
          messages: string;
          new_followers: boolean;
          paused_until: string | null;
          reposts: boolean;
          story_replies: boolean;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment_likes?: boolean;
          comments?: string;
          group_requests?: boolean;
          likes?: string;
          mentions?: string;
          message_requests?: boolean;
          messages?: string;
          new_followers?: boolean;
          paused_until?: string | null;
          reposts?: boolean;
          story_replies?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          comment_likes?: boolean;
          comments?: string;
          group_requests?: boolean;
          likes?: string;
          mentions?: string;
          message_requests?: boolean;
          messages?: string;
          new_followers?: boolean;
          paused_until?: string | null;
          reposts?: boolean;
          story_replies?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          actor_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          payload: Json | null;
          read_at: string | null;
          ref_id: string;
          silent: boolean;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          payload?: Json | null;
          read_at?: string | null;
          ref_id: string;
          silent?: boolean;
          user_id: string;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          payload?: Json | null;
          read_at?: string | null;
          ref_id?: string;
          silent?: boolean;
          user_id?: string;
        };
        Relationships: [];
      };
      post_comments: {
        Row: {
          author_id: string;
          content: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          post_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          content: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          post_id: string;
        };
        Update: {
          author_id?: string;
          content?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "post_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_media: {
        Row: {
          alt_text: string | null;
          asset_id: string;
          position: number;
          post_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          asset_id: string;
          position: number;
          post_id: string;
        };
        Update: {
          alt_text?: string | null;
          asset_id?: string;
          position?: number;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_media_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: true;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_media_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "post_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_media_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_tags: {
        Row: {
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          post_id: string;
          user_id: string;
        };
        Update: {
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "post_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_tags_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string;
          comment_count: number;
          content: string;
          course_tag: string | null;
          created_at: string;
          hashtags: string[];
          id: string;
          location: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string;
          comment_count?: number;
          content?: string;
          course_tag?: string | null;
          created_at?: string;
          hashtags?: never;
          id?: string;
          location?: string | null;
          title?: string;
        };
        Update: {
          author_id?: string;
          comment_count?: number;
          content?: string;
          course_tag?: string | null;
          created_at?: string;
          hashtags?: never;
          id?: string;
          location?: string | null;
          title?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_frame: string;
          avatar_url: string | null;
          bio: string | null;
          comments_from: string;
          cover_asset_id: string | null;
          cover_url: string | null;
          created_at: string;
          display_name: string;
          role: string;
          role_explicit: boolean;
          show_activity_status: boolean;
          show_in_suggestions: boolean;
          storage_quota_bytes: number;
          updated_at: string;
          user_id: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_frame?: string;
          avatar_url?: string | null;
          bio?: string | null;
          comments_from?: string;
          cover_asset_id?: string | null;
          cover_url?: string | null;
          created_at?: string;
          display_name: string;
          role?: string;
          role_explicit?: boolean;
          show_activity_status?: boolean;
          show_in_suggestions?: boolean;
          storage_quota_bytes?: number;
          updated_at?: string;
          user_id: string;
          website?: string | null;
        };
        Update: {
          avatar_frame?: string;
          avatar_url?: string | null;
          bio?: string | null;
          comments_from?: string;
          cover_asset_id?: string | null;
          cover_url?: string | null;
          created_at?: string;
          display_name?: string;
          role?: string;
          role_explicit?: boolean;
          show_activity_status?: boolean;
          show_in_suggestions?: boolean;
          storage_quota_bytes?: number;
          updated_at?: string;
          user_id?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_cover_asset_id_fkey";
            columns: ["cover_asset_id"];
            isOneToOne: true;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
        ];
      };
      reactions: {
        Row: {
          created_at: string;
          emoji: string;
          target_id: string;
          target_kind: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          emoji: string;
          target_id: string;
          target_kind: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          emoji?: string;
          target_id?: string;
          target_kind?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reel_comment_likes: {
        Row: {
          comment_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          comment_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reel_comment_likes_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "reel_comment_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_comment_likes_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "reel_comments";
            referencedColumns: ["id"];
          },
        ];
      };
      reel_comments: {
        Row: {
          author_id: string;
          content: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          like_count: number;
          parent_id: string | null;
          reel_id: string;
          reply_count: number;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          content: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          like_count?: number;
          parent_id?: string | null;
          reel_id: string;
          reply_count?: number;
        };
        Update: {
          author_id?: string;
          content?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          like_count?: number;
          parent_id?: string | null;
          reel_id?: string;
          reply_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "reel_comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "reel_comment_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "reel_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_comments_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reel_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_comments_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reels";
            referencedColumns: ["id"];
          },
        ];
      };
      reel_likes: {
        Row: {
          created_at: string;
          reel_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          reel_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          reel_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reel_likes_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reel_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_likes_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reels";
            referencedColumns: ["id"];
          },
        ];
      };
      reel_reposts: {
        Row: {
          created_at: string;
          reel_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          reel_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          reel_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reel_reposts_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reel_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_reposts_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reels";
            referencedColumns: ["id"];
          },
        ];
      };
      reel_views: {
        Row: {
          reel_id: string;
          user_id: string;
          viewed_at: string;
        };
        ComputedFields: never;
        Insert: {
          reel_id: string;
          user_id: string;
          viewed_at?: string;
        };
        Update: {
          reel_id?: string;
          user_id?: string;
          viewed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reel_views_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reel_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_views_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reels";
            referencedColumns: ["id"];
          },
        ];
      };
      reels: {
        Row: {
          asset_id: string;
          author_id: string;
          caption: string | null;
          created_at: string;
          duration_ms: number;
          id: string;
          like_count: number;
          repost_count: number;
          title: string;
          view_count: number;
        };
        ComputedFields: never;
        Insert: {
          asset_id: string;
          author_id: string;
          caption?: string | null;
          created_at?: string;
          duration_ms: number;
          id?: string;
          like_count?: number;
          repost_count?: number;
          title: string;
          view_count?: number;
        };
        Update: {
          asset_id?: string;
          author_id?: string;
          caption?: string | null;
          created_at?: string;
          duration_ms?: number;
          id?: string;
          like_count?: number;
          repost_count?: number;
          title?: string;
          view_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "reels_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: true;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          created_at: string;
          id: string;
          reason: string;
          reporter_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
          target_id: string;
          target_kind: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          reason: string;
          reporter_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          target_id: string;
          target_kind: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          reason?: string;
          reporter_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          target_id?: string;
          target_kind?: string;
        };
        Relationships: [];
      };
      stories: {
        Row: {
          asset_id: string;
          author_id: string;
          caption: string | null;
          created_at: string;
          expires_at: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          asset_id: string;
          author_id: string;
          caption?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
        };
        Update: {
          asset_id?: string;
          author_id?: string;
          caption?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stories_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: true;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
        ];
      };
      story_views: {
        Row: {
          story_id: string;
          user_id: string;
          viewed_at: string;
        };
        ComputedFields: never;
        Insert: {
          story_id: string;
          user_id: string;
          viewed_at?: string;
        };
        Update: {
          story_id?: string;
          user_id?: string;
          viewed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_views_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "story_feed";
            referencedColumns: ["id"];
          },
        ];
      };
      turn_config: {
        Row: {
          credential: string | null;
          id: boolean;
          urls: string[];
          username: string | null;
        };
        ComputedFields: never;
        Insert: {
          credential?: string | null;
          id?: boolean;
          urls: string[];
          username?: string | null;
        };
        Update: {
          credential?: string | null;
          id?: boolean;
          urls?: string[];
          username?: string | null;
        };
        Relationships: [];
      };
      voice_participants: {
        Row: {
          deafened: boolean;
          id: string;
          joined_at: string;
          last_seen_at: string;
          left_at: string | null;
          muted: boolean;
          session_id: string;
          sharing: boolean;
          user_id: string;
          video: boolean;
        };
        ComputedFields: never;
        Insert: {
          deafened?: boolean;
          id?: string;
          joined_at?: string;
          last_seen_at?: string;
          left_at?: string | null;
          muted?: boolean;
          session_id: string;
          sharing?: boolean;
          user_id: string;
          video?: boolean;
        };
        Update: {
          deafened?: boolean;
          id?: string;
          joined_at?: string;
          last_seen_at?: string;
          left_at?: string | null;
          muted?: boolean;
          session_id?: string;
          sharing?: boolean;
          user_id?: string;
          video?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "voice_participants_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "voice_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      voice_sessions: {
        Row: {
          channel_id: string;
          ended_at: string | null;
          id: string;
          presenter_id: string | null;
          started_at: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          ended_at?: string | null;
          id?: string;
          presenter_id?: string | null;
          started_at?: string;
        };
        Update: {
          channel_id?: string;
          ended_at?: string | null;
          id?: string;
          presenter_id?: string | null;
          started_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "voice_sessions_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      bookmark_collection_view: {
        Row: {
          cover: Json | null;
          created_at: string | null;
          id: string | null;
          item_count: number | null;
          name: string | null;
          owner_id: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          cover?: never;
          created_at?: string | null;
          id?: string | null;
          item_count?: never;
          name?: string | null;
          owner_id?: string | null;
          updated_at?: string | null;
        };
        Update: {
          cover?: never;
          created_at?: string | null;
          id?: string | null;
          item_count?: never;
          name?: string | null;
          owner_id?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      bookmark_view: {
        Row: {
          author_id: string | null;
          created_at: string | null;
          target_id: string | null;
          target_kind: string | null;
          title: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      highlight_view: {
        Row: {
          cover_kind: string | null;
          cover_path: string | null;
          cover_story_id: string | null;
          created_at: string | null;
          id: string | null;
          item_count: number | null;
          owner_id: string | null;
          title: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "highlights_cover_story_id_fkey";
            columns: ["cover_story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "highlights_cover_story_id_fkey";
            columns: ["cover_story_id"];
            isOneToOne: false;
            referencedRelation: "story_feed";
            referencedColumns: ["id"];
          },
        ];
      };
      meeting_view: {
        Row: {
          agenda: string | null;
          channel_id: string | null;
          created_at: string | null;
          created_by: string | null;
          ends_at: string | null;
          id: string | null;
          joinable_now: boolean | null;
          starts_at: string | null;
          status: string | null;
          title: string | null;
        };
        ComputedFields: never;
        Insert: {
          agenda?: string | null;
          channel_id?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          ends_at?: string | null;
          id?: string | null;
          joinable_now?: never;
          starts_at?: string | null;
          status?: string | null;
          title?: string | null;
        };
        Update: {
          agenda?: string | null;
          channel_id?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          ends_at?: string | null;
          id?: string | null;
          joinable_now?: never;
          starts_at?: string | null;
          status?: string | null;
          title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "meetings_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
        ];
      };
      message_view: {
        Row: {
          attachments: Json | null;
          author_id: string | null;
          call_log: Json | null;
          channel_id: string | null;
          client_nonce: string | null;
          content: string | null;
          created_at: string | null;
          deleted_at: string | null;
          edited_at: string | null;
          embed_kind: string | null;
          embed_ref: string | null;
          forwarded: boolean | null;
          id: string | null;
          parent_id: string | null;
          pinned_at: string | null;
          pinned_by: string | null;
          reply_count: number | null;
          reply_to: Json | null;
          seq: number | null;
          story_reply_emoji: string | null;
          story_reply_kind: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "messages_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "message_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
        ];
      };
      my_comments: {
        Row: {
          content: string | null;
          created_at: string | null;
          id: string | null;
          target_author_id: string | null;
          target_id: string | null;
          target_kind: string | null;
          target_title: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      my_post_reactions: {
        Row: {
          author_id: string | null;
          content: string | null;
          emoji: string | null;
          media: Json | null;
          post_id: string | null;
          reacted_at: string | null;
          title: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      post_view: {
        Row: {
          author_id: string | null;
          can_comment: boolean | null;
          comment_count: number | null;
          content: string | null;
          course_tag: string | null;
          created_at: string | null;
          has_media: boolean | null;
          hashtags: string[] | null;
          id: string | null;
          location: string | null;
          media: Json | null;
          tagged: string[] | null;
          title: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          can_comment?: never;
          comment_count?: number | null;
          content?: string | null;
          course_tag?: string | null;
          created_at?: string | null;
          has_media?: never;
          hashtags?: string[] | null;
          id?: string | null;
          location?: string | null;
          media?: never;
          tagged?: never;
          title?: string | null;
        };
        Update: {
          author_id?: string | null;
          can_comment?: never;
          comment_count?: number | null;
          content?: string | null;
          course_tag?: string | null;
          created_at?: string | null;
          has_media?: never;
          hashtags?: string[] | null;
          id?: string | null;
          location?: string | null;
          media?: never;
          tagged?: never;
          title?: string | null;
        };
        Relationships: [];
      };
      profile_stats: {
        Row: {
          follower_count: number | null;
          following_count: number | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          follower_count?: never;
          following_count?: never;
          user_id?: string | null;
        };
        Update: {
          follower_count?: never;
          following_count?: never;
          user_id?: string | null;
        };
        Relationships: [];
      };
      reel_comment_view: {
        Row: {
          author_id: string | null;
          content: string | null;
          created_at: string | null;
          id: string | null;
          like_count: number | null;
          liked_by_me: boolean | null;
          parent_id: string | null;
          reel_id: string | null;
          reply_count: number | null;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          content?: string | null;
          created_at?: string | null;
          id?: string | null;
          like_count?: number | null;
          liked_by_me?: never;
          parent_id?: string | null;
          reel_id?: string | null;
          reply_count?: number | null;
        };
        Update: {
          author_id?: string | null;
          content?: string | null;
          created_at?: string | null;
          id?: string | null;
          like_count?: number | null;
          liked_by_me?: never;
          parent_id?: string | null;
          reel_id?: string | null;
          reply_count?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "reel_comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "reel_comment_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "reel_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_comments_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reel_view";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reel_comments_reel_id_fkey";
            columns: ["reel_id"];
            isOneToOne: false;
            referencedRelation: "reels";
            referencedColumns: ["id"];
          },
        ];
      };
      reel_view: {
        Row: {
          asset_id: string | null;
          author_id: string | null;
          can_comment: boolean | null;
          caption: string | null;
          comment_count: number | null;
          created_at: string | null;
          duration_ms: number | null;
          id: string | null;
          like_count: number | null;
          liked_by_me: boolean | null;
          repost_count: number | null;
          reposted_by_me: boolean | null;
          title: string | null;
          video_path: string | null;
          view_count: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "reels_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: true;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
        ];
      };
      story_feed: {
        Row: {
          asset_id: string | null;
          author_id: string | null;
          caption: string | null;
          created_at: string | null;
          expires_at: string | null;
          id: string | null;
          kind: string | null;
          path: string | null;
          view_count: number | null;
          viewed_by_me: boolean | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "stories_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: true;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      add_comment: { Args: { body: string; post: string }; Returns: string };
      add_members: { Args: { channel: string; users: string[] }; Returns: number };
      add_reel_comment: { Args: { body: string; parent?: string; reel: string }; Returns: string };
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json };
      asset_in_use: { Args: { asset: string }; Returns: boolean };
      audit: {
        Args: { action: string; metadata: Json; target_id: string; target_kind: string };
        Returns: undefined;
      };
      block_user: { Args: { target: string }; Returns: string };
      broadcast_occupants: { Args: { channel: string }; Returns: undefined };
      call_answer: {
        Args: { accepted: boolean; caller: string; session: string };
        Returns: undefined;
      };
      call_cancel: {
        Args: { callee: string; session: string; timed_out?: boolean };
        Returns: undefined;
      };
      call_end: { Args: { peer: string; session: string }; Returns: undefined };
      call_log_json: { Args: { message: string }; Returns: Json };
      call_peer_check: {
        Args: { peer: string; session: string };
        Returns: {
          channel_id: string;
          ended_at: string | null;
          id: string;
          presenter_id: string | null;
          started_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "voice_sessions";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      call_ring: { Args: { callee: string; media?: string; session: string }; Returns: undefined };
      can_comment: { Args: { owner: string }; Returns: boolean };
      can_manage: { Args: { channel: string }; Returns: boolean };
      can_read_asset: { Args: { asset: string }; Returns: boolean };
      can_see_note: { Args: { audience: string; owner: string }; Returns: boolean };
      can_see_reel: { Args: { reel: string }; Returns: boolean };
      can_see_story: { Args: { story: string }; Returns: boolean };
      can_see_target: { Args: { kind: string; target: string }; Returns: boolean };
      cancel_meeting: { Args: { meeting: string }; Returns: undefined };
      channel_rows: {
        Args: { max_rows?: number; only_channel?: string; skip?: number };
        Returns: Json[];
      };
      check_highlight: {
        Args: { cover: string; story_ids: string[]; title: string };
        Returns: undefined;
      };
      claim_assets: { Args: { assets: string[]; kinds: string[] }; Returns: undefined };
      claim_screen: { Args: { session: string }; Returns: Json };
      clear_channel: { Args: { channel: string }; Returns: string };
      close_if_empty: { Args: { channel: string }; Returns: undefined };
      commit_asset: {
        Args: { asset: string };
        Returns: {
          blocked_reason: string | null;
          bucket: string;
          created_at: string;
          file_name: string;
          id: string;
          kind: string;
          message_id: string | null;
          mime_type: string;
          object_path: string;
          owner_id: string;
          size_bytes: number;
          status: string;
        };
        SetofOptions: {
          from: "*";
          to: "assets";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_channel: {
        Args: {
          course_tag?: string;
          description?: string;
          kind: string;
          max_seats?: number;
          name: string;
        };
        Returns: string;
      };
      create_highlight: {
        Args: { cover?: string; story_ids: string[]; title: string };
        Returns: string;
      };
      create_meeting: {
        Args: {
          agenda?: string;
          channel: string;
          ends_at: string;
          starts_at: string;
          title: string;
        };
        Returns: string;
      };
      create_post: {
        Args: {
          alt_texts?: string[];
          asset_ids?: string[];
          content?: string;
          course_tag?: string;
          location?: string;
          tagged?: string[];
          title?: string;
        };
        Returns: string;
      };
      create_reel: {
        Args: { asset: string; caption?: string; duration_ms: number; title: string };
        Returns: string;
      };
      create_report: {
        Args: { reason: string; target_id: string; target_kind: string };
        Returns: string;
      };
      create_story: { Args: { asset: string; caption?: string }; Returns: string };
      create_upload_intent: {
        Args: { bucket: string; content_type?: string; file_name: string; size_bytes: number };
        Returns: {
          id: string;
          mime: string;
          path: string;
        }[];
      };
      delete_asset: { Args: { asset: string }; Returns: string };
      delete_channel: { Args: { channel: string }; Returns: undefined };
      delete_comment: { Args: { comment: string; post: string }; Returns: undefined };
      delete_message: { Args: { message: string }; Returns: undefined };
      delete_post: { Args: { post: string }; Returns: string[] };
      delete_reel: { Args: { reel: string }; Returns: string };
      delete_reel_comment: { Args: { comment: string }; Returns: undefined };
      delete_story: { Args: { story: string }; Returns: string };
      edit_message: { Args: { body: string; message: string }; Returns: undefined };
      file_type: { Args: { file_name: string; hint?: string }; Returns: Record<string, unknown> };
      finish_call: {
        Args: {
          final: string;
          log: Omit<
            Database["community"]["Tables"]["call_logs"]["Row"],
            Database["community"]["Tables"]["call_logs"]["ComputedFields"]
          >;
        };
        Returns: undefined;
      };
      finish_calls: { Args: { person: string; session: string }; Returns: undefined };
      follow_suggestions: {
        Args: { max_rows?: number };
        Returns: {
          followed_by: string[];
          followed_by_count: number;
          mutual_count: number;
          user_id: string;
        }[];
      };
      hashtags: { Args: { body: string }; Returns: string[] };
      ice_servers: { Args: Record<PropertyKey, never>; Returns: Json };
      in_voice: { Args: { session: string }; Returns: boolean };
      inbox_folder_of: { Args: { channel: string; member: string }; Returns: string };
      is_blocked_either: { Args: { a: string; b: string }; Returns: boolean };
      is_member: { Args: { channel: string }; Returns: boolean };
      is_muted: { Args: { channel: string; member: string }; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      join_voice: { Args: { channel: string }; Returns: Json };
      leave_channel: { Args: { channel: string }; Returns: undefined };
      leave_voice: { Args: { session: string }; Returns: undefined };
      like_reel: { Args: { liked: boolean; reel: string }; Returns: number };
      like_reel_comment: { Args: { comment: string; liked: boolean }; Returns: number };
      mark_all_notifications_read: { Args: Record<PropertyKey, never>; Returns: number };
      mark_notification_read: { Args: { notification: string }; Returns: number };
      mark_read: { Args: { channel: string; upto: number }; Returns: undefined };
      mark_unread: { Args: { channel: string }; Returns: undefined };
      member_json: { Args: { target: string }; Returns: Json };
      member_rows: {
        Args: { max_rows?: number; q?: string; role?: string; skip?: number };
        Returns: {
          member: Json;
          total: number;
        }[];
      };
      my_member: { Args: Record<PropertyKey, never>; Returns: Json };
      my_role: { Args: { channel: string }; Returns: string };
      notify: {
        Args: { kind: string; payload?: Json; recipient: string; ref: string };
        Returns: undefined;
      };
      notify_as: {
        Args: { actor: string; kind: string; payload: Json; recipient: string; ref: string };
        Returns: undefined;
      };
      open_direct: { Args: { group_name?: string; peers: string[] }; Returns: string };
      put_note: { Args: { audience?: string; body: string }; Returns: undefined };
      quota_bytes: { Args: Record<PropertyKey, never>; Returns: number };
      reaction_summaries: {
        Args: { kind: string; targets: string[] };
        Returns: {
          count: number;
          emoji: string;
          first_at: string;
          reacted_by_me: boolean;
          target_id: string;
        }[];
      };
      release_screen: { Args: { session: string }; Returns: undefined };
      remove_member: { Args: { channel: string; target: string }; Returns: undefined };
      reply_story: {
        Args: { body?: string; emoji?: string; story: string };
        Returns: {
          channel: string;
          message: string;
        }[];
      };
      repost_reel: { Args: { reel: string; reposted: boolean }; Returns: number };
      require_member: { Args: { channel: string }; Returns: string };
      require_reel: { Args: { reel: string }; Returns: string };
      require_user: { Args: Record<PropertyKey, never>; Returns: string };
      resolve_report: {
        Args: { note?: string; report: string; status: string };
        Returns: undefined;
      };
      search: {
        Args: { kind?: string; max_rows?: number; q: string; skip?: number };
        Returns: {
          author_id: string;
          body: string;
          channel_id: string;
          created_at: string;
          hit_kind: string;
          id: string;
          title: string;
          total: number;
        }[];
      };
      send_message: {
        Args: {
          attachments?: string[];
          body: string;
          channel: string;
          embed_kind?: string;
          embed_ref?: string;
          is_forward?: boolean;
          nonce: string;
          parent?: string;
          reply_to?: string;
        };
        Returns: string;
      };
      send_to: { Args: { event: string; payload: Json; person: string }; Returns: undefined };
      session_json: { Args: { session: string }; Returns: Json };
      set_cover: { Args: { asset?: string }; Returns: string };
      set_member_quota: {
        Args: { quota_bytes: number; reason?: string; target: string };
        Returns: Json;
      };
      set_member_role: { Args: { reason?: string; role: string; target: string }; Returns: Json };
      set_nickname: { Args: { channel: string; nick: string; target: string }; Returns: undefined };
      set_pin: { Args: { message: string; pinned: boolean }; Returns: undefined };
      set_voice_state: {
        Args: { deafened?: boolean; muted?: boolean; session: string; video?: boolean };
        Returns: Json;
      };
      storage_can_purge: { Args: { bucket: string; name: string }; Returns: boolean };
      storage_can_read: { Args: { bucket: string; name: string }; Returns: boolean };
      storage_can_upload: { Args: { bucket: string; name: string }; Returns: boolean };
      story_insights: { Args: { story: string }; Returns: Json };
      sweep_calls: { Args: Record<PropertyKey, never>; Returns: undefined };
      sweep_voice: { Args: { channel?: string }; Returns: undefined };
      update_channel: {
        Args: { channel: string; new_description?: string; new_name?: string };
        Returns: undefined;
      };
      update_highlight: {
        Args: {
          cover?: string;
          highlight: string;
          set_cover?: boolean;
          story_ids?: string[];
          title?: string;
        };
        Returns: undefined;
      };
      update_inbox: {
        Args: { channel: string; folder?: string; mute?: boolean; pinned?: boolean };
        Returns: undefined;
      };
      used_bytes: { Args: { except_asset?: string; owner: string }; Returns: number };
      view_reel: { Args: { reel: string }; Returns: number };
      view_story: { Args: { story: string }; Returns: number };
      voice_heartbeat: { Args: { session: string }; Returns: boolean };
      voice_occupants: { Args: { channel: string }; Returns: Json };
      voice_sessions_list: { Args: { channel?: string }; Returns: Json[] };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  crocnotes: {
    Tables: {
      items: {
        Row: {
          data: Json;
          id: string;
          kind: string;
          updated_at: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          data: Json;
          id: string;
          kind: string;
          updated_at: number;
          user_id?: string;
        };
        Update: {
          data?: Json;
          id?: string;
          kind?: string;
          updated_at?: number;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  hub: {
    Tables: {
      admin_actions: {
        Row: {
          action: string;
          actor: string | null;
          at: string;
          detail: Json | null;
          id: number;
          target: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          at?: string;
          detail?: Json | null;
          id?: never;
          target?: string | null;
        };
        Update: {
          action?: string;
          actor?: string | null;
          at?: string;
          detail?: Json | null;
          id?: never;
          target?: string | null;
        };
        Relationships: [];
      };
      apps: {
        Row: {
          login: boolean;
          message: string;
          slug: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          login?: boolean;
          message?: string;
          slug: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          login?: boolean;
          message?: string;
          slug?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      contact_messages: {
        Row: {
          channel: string | null;
          created_at: string;
          email: string;
          id: number;
          message: string;
          name: string;
          read_at: string | null;
          topic: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          channel?: string | null;
          created_at?: string;
          email: string;
          id?: never;
          message: string;
          name: string;
          read_at?: string | null;
          topic: string;
          user_id?: string | null;
        };
        Update: {
          channel?: string | null;
          created_at?: string;
          email?: string;
          id?: never;
          message?: string;
          name?: string;
          read_at?: string | null;
          topic?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      flags: {
        Row: {
          key: string;
          note: string;
          rollout: string;
          testers: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          note?: string;
          rollout?: string;
          testers?: string[];
          updated_at?: string;
        };
        Update: {
          key?: string;
          note?: string;
          rollout?: string;
          testers?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
      online: {
        Row: {
          app: string;
          path: string;
          seen_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app: string;
          path: string;
          seen_at?: string;
          user_id?: string;
        };
        Update: {
          app?: string;
          path?: string;
          seen_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          bio: string;
          display_name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string;
          display_name: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          bio?: string;
          display_name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          announcement: string;
          id: boolean;
          launch_at: string;
          soon_message: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          announcement?: string;
          id?: boolean;
          launch_at?: string;
          soon_message?: string;
          updated_at?: string;
        };
        Update: {
          announcement?: string;
          id?: boolean;
          launch_at?: string;
          soon_message?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      visits: {
        Row: {
          app: string;
          at: string;
          id: number;
          path: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          app: string;
          at?: string;
          id?: never;
          path: string;
          user_id?: string;
        };
        Update: {
          app?: string;
          at?: string;
          id?: never;
          path?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_alerts: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_contact_messages: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_delete_contact: { Args: { p_id: number }; Returns: undefined };
      admin_delete_flag: { Args: { key: string }; Returns: undefined };
      admin_flags: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_history: { Args: { q?: string; source?: string; trash?: boolean }; Returns: Json };
      admin_kpis: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_log: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_mark_contact: { Args: { p_id: number; p_read: boolean }; Returns: undefined };
      admin_restore: { Args: { id: number; source: string }; Returns: undefined };
      admin_reveal: { Args: { target: string }; Returns: Json };
      admin_search: { Args: { q: string }; Returns: Json };
      admin_set_admin: { Args: { make: boolean; target: string }; Returns: undefined };
      admin_set_app: {
        Args: { login: boolean; message: string; slug: string; status: string };
        Returns: undefined;
      };
      admin_set_banned: { Args: { banned: boolean; target: string }; Returns: undefined };
      admin_set_flag: {
        Args: { key: string; note: string; rollout: string; testers: string[] };
        Returns: undefined;
      };
      admin_set_settings: {
        Args: { announcement: string; launch_at: string; soon_message: string };
        Returns: undefined;
      };
      admin_sign_out: { Args: { target: string }; Returns: undefined };
      admin_suspend: { Args: { target: string; until: string }; Returns: undefined };
      admin_timeline: { Args: { target: string }; Returns: Json };
      admin_users: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_visits: { Args: { days?: number }; Returns: Json };
      gate: { Args: { app: string }; Returns: Json };
      mask_email: { Args: { e: string }; Returns: string };
      mask_phone: { Args: { p: string }; Returns: string };
      my_flags: { Args: Record<PropertyKey, never>; Returns: string[] };
      require_admin: { Args: Record<PropertyKey, never>; Returns: undefined };
      require_not_owner: { Args: { target: string }; Returns: undefined };
      require_owner: { Args: Record<PropertyKey, never>; Returns: undefined };
      send_contact: {
        Args: { p_channel: string; p_message: string; p_name: string; p_topic: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  stream: {
    Tables: {
      comment_reports: {
        Row: {
          comment_id: string;
          created_at: string;
          reason: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment_id: string;
          created_at?: string;
          reason: string;
          user_id?: string;
        };
        Update: {
          comment_id?: string;
          created_at?: string;
          reason?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comment_reports_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
        ];
      };
      comments: {
        Row: {
          body: string;
          created_at: string;
          edited_at: string | null;
          hearted: boolean;
          id: string;
          parent_id: string | null;
          pinned: boolean;
          replies: number;
          user_id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          edited_at?: string | null;
          hearted?: boolean;
          id?: string;
          parent_id?: string | null;
          pinned?: boolean;
          replies?: number;
          user_id?: string;
          youtube_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          edited_at?: string | null;
          hearted?: boolean;
          id?: string;
          parent_id?: string | null;
          pinned?: boolean;
          replies?: number;
          user_id?: string;
          youtube_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
        ];
      };
      custom_playlists: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          profile_id: string;
          shared: boolean;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          profile_id: string;
          shared?: boolean;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          profile_id?: string;
          shared?: boolean;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "custom_playlists_profile_id_user_id_fkey";
            columns: ["profile_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      episodes: {
        Row: {
          credits_s: number | null;
          id: string;
          intro_end_s: number | null;
          intro_start_s: number | null;
          name: string;
          number: number;
          runtime_s: number | null;
          season: number;
          synopsis: string;
          title_id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          credits_s?: number | null;
          id?: string;
          intro_end_s?: number | null;
          intro_start_s?: number | null;
          name: string;
          number: number;
          runtime_s?: number | null;
          season: number;
          synopsis?: string;
          title_id: string;
          youtube_id: string;
        };
        Update: {
          credits_s?: number | null;
          id?: string;
          intro_end_s?: number | null;
          intro_start_s?: number | null;
          name?: string;
          number?: number;
          runtime_s?: number | null;
          season?: number;
          synopsis?: string;
          title_id?: string;
          youtube_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "episodes_title_id_fkey";
            columns: ["title_id"];
            isOneToOne: false;
            referencedRelation: "titles";
            referencedColumns: ["id"];
          },
        ];
      };
      featured: {
        Row: {
          author: string;
          created_at: string;
          id: string;
          kind: string;
          position: number;
          title: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          author?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          position?: number;
          title: string;
          youtube_id: string;
        };
        Update: {
          author?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          position?: number;
          title?: string;
          youtube_id?: string;
        };
        Relationships: [];
      };
      items: {
        Row: {
          author: string;
          created_at: string;
          id: string;
          kind: string;
          title: string;
          user_id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          author?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          title: string;
          user_id?: string;
          youtube_id: string;
        };
        Update: {
          author?: string;
          created_at?: string;
          id?: string;
          kind?: string;
          title?: string;
          user_id?: string;
          youtube_id?: string;
        };
        Relationships: [];
      };
      music_liked_tracks: {
        Row: {
          created_at: string;
          track_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          track_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          track_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "music_liked_tracks_track_id_fkey";
            columns: ["track_id"];
            isOneToOne: false;
            referencedRelation: "music_track_cache";
            referencedColumns: ["id"];
          },
        ];
      };
      music_playlist_tracks: {
        Row: {
          created_at: string;
          playlist_id: string;
          position: number;
          track_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          playlist_id: string;
          position: number;
          track_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          playlist_id?: string;
          position?: number;
          track_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "music_playlist_tracks_playlist_id_user_id_fkey";
            columns: ["playlist_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "music_playlists";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "music_playlist_tracks_track_id_fkey";
            columns: ["track_id"];
            isOneToOne: false;
            referencedRelation: "music_track_cache";
            referencedColumns: ["id"];
          },
        ];
      };
      music_playlists: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      music_track_cache: {
        Row: {
          album: string;
          artist: string;
          artwork_url: string | null;
          duration_s: number | null;
          fetched_at: string;
          id: string;
          preview_url: string | null;
          search: unknown;
          title: string;
          youtube_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          album?: string;
          artist: string;
          artwork_url?: string | null;
          duration_s?: number | null;
          fetched_at?: string;
          id: string;
          preview_url?: string | null;
          search?: never;
          title: string;
          youtube_id?: string | null;
        };
        Update: {
          album?: string;
          artist?: string;
          artwork_url?: string | null;
          duration_s?: number | null;
          fetched_at?: string;
          id?: string;
          preview_url?: string | null;
          search?: never;
          title?: string;
          youtube_id?: string | null;
        };
        Relationships: [];
      };
      my_list: {
        Row: {
          created_at: string;
          profile_id: string;
          title_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          profile_id: string;
          title_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          profile_id?: string;
          title_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "my_list_profile_id_user_id_fkey";
            columns: ["profile_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "my_list_title_id_fkey";
            columns: ["title_id"];
            isOneToOne: false;
            referencedRelation: "titles";
            referencedColumns: ["id"];
          },
        ];
      };
      playlist_items: {
        Row: {
          created_at: string;
          episode_id: string | null;
          playlist_id: string;
          position: number;
          title_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          episode_id?: string | null;
          playlist_id: string;
          position: number;
          title_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          episode_id?: string | null;
          playlist_id?: string;
          position?: number;
          title_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "playlist_items_episode_id_fkey";
            columns: ["episode_id"];
            isOneToOne: false;
            referencedRelation: "episodes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "playlist_items_playlist_id_user_id_fkey";
            columns: ["playlist_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "custom_playlists";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "playlist_items_title_id_fkey";
            columns: ["title_id"];
            isOneToOne: false;
            referencedRelation: "titles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar: string;
          created_at: string;
          id: string;
          locked: boolean | null;
          maturity: number;
          name: string;
          pin_fails: number;
          pin_hash: string | null;
          pin_locked_until: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar?: string;
          created_at?: string;
          id?: string;
          locked?: never;
          maturity?: number;
          name: string;
          pin_fails?: number;
          pin_hash?: string | null;
          pin_locked_until?: string | null;
          user_id?: string;
        };
        Update: {
          avatar?: string;
          created_at?: string;
          id?: string;
          locked?: never;
          maturity?: number;
          name?: string;
          pin_fails?: number;
          pin_hash?: string | null;
          pin_locked_until?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      progress: {
        Row: {
          duration: number;
          seconds: number;
          updated_at: string;
          user_id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          duration?: number;
          seconds: number;
          updated_at?: string;
          user_id?: string;
          youtube_id: string;
        };
        Update: {
          duration?: number;
          seconds?: number;
          updated_at?: string;
          user_id?: string;
          youtube_id?: string;
        };
        Relationships: [];
      };
      rooms: {
        Row: {
          created_at: string;
          host: string;
          id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          host?: string;
          id?: string;
          youtube_id: string;
        };
        Update: {
          created_at?: string;
          host?: string;
          id?: string;
          youtube_id?: string;
        };
        Relationships: [];
      };
      scene_xray_markers: {
        Row: {
          detail: string;
          end_s: number;
          id: string;
          kind: string;
          label: string;
          start_s: number;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          detail?: string;
          end_s: number;
          id?: string;
          kind: string;
          label: string;
          start_s: number;
          youtube_id: string;
        };
        Update: {
          detail?: string;
          end_s?: number;
          id?: string;
          kind?: string;
          label?: string;
          start_s?: number;
          youtube_id?: string;
        };
        Relationships: [];
      };
      segment_votes: {
        Row: {
          segment_id: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          segment_id: string;
          user_id?: string;
          value: number;
        };
        Update: {
          segment_id?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "segment_votes_segment_id_fkey";
            columns: ["segment_id"];
            isOneToOne: false;
            referencedRelation: "video_segments";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          channel_id: string;
          created_at: string;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          created_at?: string;
          title: string;
          user_id?: string;
        };
        Update: {
          channel_id?: string;
          created_at?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      timestamp_notes: {
        Row: {
          at_s: number;
          body: string;
          created_at: string;
          id: string;
          search: unknown;
          shared: boolean;
          user_id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          at_s: number;
          body: string;
          created_at?: string;
          id?: string;
          search?: never;
          shared?: boolean;
          user_id?: string;
          youtube_id: string;
        };
        Update: {
          at_s?: number;
          body?: string;
          created_at?: string;
          id?: string;
          search?: never;
          shared?: boolean;
          user_id?: string;
          youtube_id?: string;
        };
        Relationships: [];
      };
      titles: {
        Row: {
          cast_names: string[];
          created_at: string;
          directors: string[];
          genres: string[];
          id: string;
          kind: string;
          maturity: number;
          moods: string[];
          name: string;
          published: boolean;
          runtime_s: number | null;
          search: unknown;
          synopsis: string;
          trailer_id: string | null;
          year: number | null;
          youtube_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cast_names?: string[];
          created_at?: string;
          directors?: string[];
          genres?: string[];
          id?: string;
          kind: string;
          maturity?: number;
          moods?: string[];
          name: string;
          published?: boolean;
          runtime_s?: number | null;
          search?: never;
          synopsis?: string;
          trailer_id?: string | null;
          year?: number | null;
          youtube_id?: string | null;
        };
        Update: {
          cast_names?: string[];
          created_at?: string;
          directors?: string[];
          genres?: string[];
          id?: string;
          kind?: string;
          maturity?: number;
          moods?: string[];
          name?: string;
          published?: boolean;
          runtime_s?: number | null;
          search?: never;
          synopsis?: string;
          trailer_id?: string | null;
          year?: number | null;
          youtube_id?: string | null;
        };
        Relationships: [];
      };
      video_engagement: {
        Row: {
          created_at: string;
          user_id: string;
          value: number;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id?: string;
          value: number;
          youtube_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
          value?: number;
          youtube_id?: string;
        };
        Relationships: [];
      };
      video_segments: {
        Row: {
          category: string;
          created_at: string;
          end_s: number;
          id: string;
          score: number;
          start_s: number;
          user_id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          end_s: number;
          id?: string;
          score?: number;
          start_s: number;
          user_id?: string;
          youtube_id: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          end_s?: number;
          id?: string;
          score?: number;
          start_s?: number;
          user_id?: string;
          youtube_id?: string;
        };
        Relationships: [];
      };
      video_stats: {
        Row: {
          comments: number;
          dislikes: number;
          likes: number;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          comments?: number;
          dislikes?: number;
          likes?: number;
          youtube_id: string;
        };
        Update: {
          comments?: number;
          dislikes?: number;
          likes?: number;
          youtube_id?: string;
        };
        Relationships: [];
      };
      watch_progress: {
        Row: {
          duration_s: number;
          episode_id: string | null;
          position_s: number;
          profile_id: string;
          title_id: string;
          updated_at: string;
          user_id: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          duration_s?: number;
          episode_id?: string | null;
          position_s: number;
          profile_id: string;
          title_id: string;
          updated_at?: string;
          user_id?: string;
          youtube_id: string;
        };
        Update: {
          duration_s?: number;
          episode_id?: string | null;
          position_s?: number;
          profile_id?: string;
          title_id?: string;
          updated_at?: string;
          user_id?: string;
          youtube_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "watch_progress_episode_id_fkey";
            columns: ["episode_id"];
            isOneToOne: false;
            referencedRelation: "episodes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "watch_progress_profile_id_user_id_fkey";
            columns: ["profile_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id", "user_id"];
          },
          {
            foreignKeyName: "watch_progress_title_id_fkey";
            columns: ["title_id"];
            isOneToOne: false;
            referencedRelation: "titles";
            referencedColumns: ["id"];
          },
        ];
      };
      yt_catalog_cache: {
        Row: {
          channel_id: string | null;
          channel_title: string;
          duration_s: number | null;
          fetched_at: string;
          published_at: string | null;
          search: unknown;
          source: string;
          title: string;
          youtube_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id?: string | null;
          channel_title?: string;
          duration_s?: number | null;
          fetched_at?: string;
          published_at?: string | null;
          search?: never;
          source: string;
          title: string;
          youtube_id: string;
        };
        Update: {
          channel_id?: string | null;
          channel_title?: string;
          duration_s?: number | null;
          fetched_at?: string;
          published_at?: string | null;
          search?: never;
          source?: string;
          title?: string;
          youtube_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      my_taste: {
        Row: {
          channel_id: string | null;
          last_watched: string | null;
          weight: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      can_steer: { Args: { room: string }; Returns: boolean };
      can_watch: { Args: { room: string }; Returns: boolean };
      check_profile_pin: { Args: { pin: string; profile: string }; Returns: boolean };
      set_profile_pin: {
        Args: { new_pin: string; old_pin: string; profile: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  tarot: {
    Tables: {
      checkins: {
        Row: {
          coins: number;
          day: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          coins: number;
          day: string;
          user_id: string;
        };
        Update: {
          coins?: number;
          day?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          birth_date: string | null;
          created_at: string;
          gender: string;
          nickname: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          birth_date?: string | null;
          created_at?: string;
          gender?: string;
          nickname: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          birth_date?: string | null;
          created_at?: string;
          gender?: string;
          nickname?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          endpoint: string;
          p256dh: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string;
          endpoint: string;
          p256dh: string;
          user_id?: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          endpoint?: string;
          p256dh?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      readings: {
        Row: {
          cards: NonNullable<Json>;
          cost: number;
          created_at: string;
          hidden: boolean;
          id: string;
          question: string | null;
          spread: string;
          topic: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cards: NonNullable<Json>;
          cost: number;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          question?: string | null;
          spread: string;
          topic: string;
          user_id?: string;
        };
        Update: {
          cards?: NonNullable<Json>;
          cost?: number;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          question?: string | null;
          spread?: string;
          topic?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      check_in: {
        Args: Record<PropertyKey, never>;
        Returns: {
          checked_today: boolean;
          coins: number;
          earned: number;
          streak: number;
        }[];
      };
      drop_push: { Args: { push_endpoint: string }; Returns: undefined };
      my_status: {
        Args: Record<PropertyKey, never>;
        Returns: {
          checked_today: boolean;
          coins: number;
          streak: number;
        }[];
      };
      record_reading: {
        Args: { cards: Json; question: string; spread: string; topic: string };
        Returns: number;
      };
      save_push: {
        Args: { push_auth: string; push_endpoint: string; push_p256dh: string };
        Returns: undefined;
      };
      spread_cost: { Args: { spread: string }; Returns: number };
      streak: { Args: { until: string; who: string }; Returns: number };
      today: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  toolboxes: {
    Tables: {
      favorites: {
        Row: {
          created_at: string;
          slug: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          slug: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          slug?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      sync_items: {
        Row: {
          path: string;
          sha256: string;
          size_bytes: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          path: string;
          sha256: string;
          size_bytes: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          path?: string;
          sha256?: string;
          size_bytes?: number;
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
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  versus: {
    Tables: {
      pcs: {
        Row: {
          id: string;
          label: string;
          scan: Json;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          label: string;
          scan: Json;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          id?: string;
          label?: string;
          scan?: Json;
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
      shared_pcs: {
        Args: never;
        Returns: {
          id: string;
          label: string;
          mine: boolean;
          online: boolean;
          scan: Json;
          updated_at: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  canva: {
    Enums: {},
  },
  cms: {
    Enums: {},
  },
  commerce: {
    Enums: {},
  },
  community: {
    Enums: {},
  },
  crocnotes: {
    Enums: {},
  },
  hub: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
  stream: {
    Enums: {},
  },
  tarot: {
    Enums: {},
  },
  toolboxes: {
    Enums: {},
  },
  versus: {
    Enums: {},
  },
} as const;
