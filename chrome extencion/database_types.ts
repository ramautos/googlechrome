/**
 * APP CLOUDE CRM - Database Type Definitions
 * Auto-generated from Supabase schema
 * Multi-tenant Chrome Extension CRM with WhatsApp Integration
 */

// =============================================
// CORE TYPES
// =============================================

export type DatabaseSchema = {
  public: {
    Tables: {
      organizations: Organization;
      users: User;
      whatsapp_instances: WhatsAppInstance;
      whatsapp_conversations: WhatsAppConversation;
      whatsapp_messages: WhatsAppMessage;
      crm_contacts: CRMContact;
      crm_opportunities: CRMOpportunity;
      ai_analyses: AIAnalysis;
      ai_cache: AICache;
      activities: Activity;
      webhook_logs: WebhookLog;
      analytics_daily: AnalyticsDaily;
      metrics_realtime: MetricsRealtime;
    };
    Views: {
      // Views can be added here
    };
    Functions: {
      get_user_organization_id: {
        Args: Record<string, never>;
        Returns: string;
      };
      cleanup_expired_cache: {
        Args: Record<string, never>;
        Returns: number;
      };
      cleanup_old_webhook_logs: {
        Args: Record<string, never>;
        Returns: number;
      };
      cleanup_old_metrics: {
        Args: Record<string, never>;
        Returns: number;
      };
      validate_migration: {
        Args: Record<string, never>;
        Returns: Array<{
          check_name: string;
          status: string;
          count_result: number;
          details: string;
        }>;
      };
    };
    Enums: {
      subscription_tier: 'basic' | 'pro' | 'enterprise';
      user_role: 'admin' | 'manager' | 'agent' | 'viewer';
      instance_status: 'connected' | 'disconnected' | 'connecting' | 'error';
      conversation_status: 'active' | 'archived' | 'blocked';
      message_direction: 'inbound' | 'outbound';
      message_type: 'text' | 'image' | 'document' | 'audio' | 'video' | 'location' | 'contact';
      message_status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
      lifecycle_stage: 'lead' | 'prospect' | 'customer' | 'inactive';
      opportunity_status: 'open' | 'won' | 'lost' | 'cancelled';
      analysis_type: 'resumir' | 'speech_de_venta' | 'sentiment' | 'intent' | 'custom';
      analysis_status: 'pending' | 'processing' | 'completed' | 'failed';
    };
  };
};

// =============================================
// TABLE TYPE DEFINITIONS
// =============================================

export type Organization = {
  Row: {
    id: string;
    name: string;
    domain: string | null;
    subscription_tier: DatabaseSchema['public']['Enums']['subscription_tier'];
    max_users: number;
    max_instances: number;
    settings: Json;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
  };
  Insert: {
    id?: string;
    name: string;
    domain?: string | null;
    subscription_tier?: DatabaseSchema['public']['Enums']['subscription_tier'];
    max_users?: number;
    max_instances?: number;
    settings?: Json;
    created_at?: string;
    updated_at?: string;
    deleted_at?: string | null;
  };
  Update: {
    id?: string;
    name?: string;
    domain?: string | null;
    subscription_tier?: DatabaseSchema['public']['Enums']['subscription_tier'];
    max_users?: number;
    max_instances?: number;
    settings?: Json;
    created_at?: string;
    updated_at?: string;
    deleted_at?: string | null;
  };
};

export type User = {
  Row: {
    id: string;
    organization_id: string;
    email: string;
    full_name: string;
    role: DatabaseSchema['public']['Enums']['user_role'];
    permissions: Json;
    last_login_at: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    email: string;
    full_name: string;
    role?: DatabaseSchema['public']['Enums']['user_role'];
    permissions?: Json;
    last_login_at?: string | null;
    is_active?: boolean;
    created_at?: string;
    updated_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    email?: string;
    full_name?: string;
    role?: DatabaseSchema['public']['Enums']['user_role'];
    permissions?: Json;
    last_login_at?: string | null;
    is_active?: boolean;
    created_at?: string;
    updated_at?: string;
  };
};

export type WhatsAppInstance = {
  Row: {
    id: string;
    organization_id: string;
    instance_name: string;
    phone_number: string | null;
    display_name: string | null;
    status: DatabaseSchema['public']['Enums']['instance_status'];
    qr_code: string | null;
    qr_generated_at: string | null;
    evolution_instance_id: string | null;
    evolution_config: Json;
    webhook_url: string | null;
    last_connected_at: string | null;
    connection_errors: number;
    created_by: string | null;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    instance_name: string;
    phone_number?: string | null;
    display_name?: string | null;
    status?: DatabaseSchema['public']['Enums']['instance_status'];
    qr_code?: string | null;
    qr_generated_at?: string | null;
    evolution_instance_id?: string | null;
    evolution_config?: Json;
    webhook_url?: string | null;
    last_connected_at?: string | null;
    connection_errors?: number;
    created_by?: string | null;
    created_at?: string;
    updated_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    instance_name?: string;
    phone_number?: string | null;
    display_name?: string | null;
    status?: DatabaseSchema['public']['Enums']['instance_status'];
    qr_code?: string | null;
    qr_generated_at?: string | null;
    evolution_instance_id?: string | null;
    evolution_config?: Json;
    webhook_url?: string | null;
    last_connected_at?: string | null;
    connection_errors?: number;
    created_by?: string | null;
    created_at?: string;
    updated_at?: string;
  };
};

export type WhatsAppConversation = {
  Row: {
    id: string;
    organization_id: string;
    instance_id: string;
    contact_phone: string;
    contact_name: string | null;
    conversation_status: DatabaseSchema['public']['Enums']['conversation_status'];
    last_message_at: string | null;
    last_message_preview: string | null;
    unread_count: number;
    tags: string[];
    metadata: Json;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    instance_id: string;
    contact_phone: string;
    contact_name?: string | null;
    conversation_status?: DatabaseSchema['public']['Enums']['conversation_status'];
    last_message_at?: string | null;
    last_message_preview?: string | null;
    unread_count?: number;
    tags?: string[];
    metadata?: Json;
    created_at?: string;
    updated_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    instance_id?: string;
    contact_phone?: string;
    contact_name?: string | null;
    conversation_status?: DatabaseSchema['public']['Enums']['conversation_status'];
    last_message_at?: string | null;
    last_message_preview?: string | null;
    unread_count?: number;
    tags?: string[];
    metadata?: Json;
    created_at?: string;
    updated_at?: string;
  };
};

export type WhatsAppMessage = {
  Row: {
    id: string;
    organization_id: string;
    conversation_id: string;
    message_id: string | null;
    direction: DatabaseSchema['public']['Enums']['message_direction'];
    message_type: DatabaseSchema['public']['Enums']['message_type'];
    content: string | null;
    media_url: string | null;
    media_type: string | null;
    sender_phone: string | null;
    sender_name: string | null;
    timestamp: string;
    status: DatabaseSchema['public']['Enums']['message_status'];
    metadata: Json;
    created_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    conversation_id: string;
    message_id?: string | null;
    direction: DatabaseSchema['public']['Enums']['message_direction'];
    message_type?: DatabaseSchema['public']['Enums']['message_type'];
    content?: string | null;
    media_url?: string | null;
    media_type?: string | null;
    sender_phone?: string | null;
    sender_name?: string | null;
    timestamp: string;
    status?: DatabaseSchema['public']['Enums']['message_status'];
    metadata?: Json;
    created_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    conversation_id?: string;
    message_id?: string | null;
    direction?: DatabaseSchema['public']['Enums']['message_direction'];
    message_type?: DatabaseSchema['public']['Enums']['message_type'];
    content?: string | null;
    media_url?: string | null;
    media_type?: string | null;
    sender_phone?: string | null;
    sender_name?: string | null;
    timestamp?: string;
    status?: DatabaseSchema['public']['Enums']['message_status'];
    metadata?: Json;
    created_at?: string;
  };
};

export type CRMContact = {
  Row: {
    id: string;
    organization_id: string;
    phone: string;
    email: string | null;
    name: string;
    company: string | null;
    position: string | null;
    source: string | null;
    tags: string[];
    custom_fields: Json;
    lead_score: number;
    lifecycle_stage: DatabaseSchema['public']['Enums']['lifecycle_stage'];
    assigned_to: string | null;
    last_contacted_at: string | null;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    phone: string;
    email?: string | null;
    name: string;
    company?: string | null;
    position?: string | null;
    source?: string | null;
    tags?: string[];
    custom_fields?: Json;
    lead_score?: number;
    lifecycle_stage?: DatabaseSchema['public']['Enums']['lifecycle_stage'];
    assigned_to?: string | null;
    last_contacted_at?: string | null;
    created_at?: string;
    updated_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    phone?: string;
    email?: string | null;
    name?: string;
    company?: string | null;
    position?: string | null;
    source?: string | null;
    tags?: string[];
    custom_fields?: Json;
    lead_score?: number;
    lifecycle_stage?: DatabaseSchema['public']['Enums']['lifecycle_stage'];
    assigned_to?: string | null;
    last_contacted_at?: string | null;
    created_at?: string;
    updated_at?: string;
  };
};

export type CRMOpportunity = {
  Row: {
    id: string;
    organization_id: string;
    contact_id: string;
    title: string;
    description: string | null;
    value: number | null;
    currency: string;
    stage: string;
    probability: number;
    expected_close_date: string | null;
    actual_close_date: string | null;
    status: DatabaseSchema['public']['Enums']['opportunity_status'];
    assigned_to: string | null;
    created_by: string;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    contact_id: string;
    title: string;
    description?: string | null;
    value?: number | null;
    currency?: string;
    stage: string;
    probability?: number;
    expected_close_date?: string | null;
    actual_close_date?: string | null;
    status?: DatabaseSchema['public']['Enums']['opportunity_status'];
    assigned_to?: string | null;
    created_by: string;
    created_at?: string;
    updated_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    contact_id?: string;
    title?: string;
    description?: string | null;
    value?: number | null;
    currency?: string;
    stage?: string;
    probability?: number;
    expected_close_date?: string | null;
    actual_close_date?: string | null;
    status?: DatabaseSchema['public']['Enums']['opportunity_status'];
    assigned_to?: string | null;
    created_by?: string;
    created_at?: string;
    updated_at?: string;
  };
};

export type AIAnalysis = {
  Row: {
    id: string;
    organization_id: string;
    user_id: string;
    contact_id: string | null;
    opportunity_id: string | null;
    conversation_id: string | null;
    analysis_type: DatabaseSchema['public']['Enums']['analysis_type'];
    source_url: string;
    source_title: string | null;
    input_data: Json;
    analysis_result: Json;
    confidence_score: number | null;
    processing_time_ms: number | null;
    model_version: string | null;
    status: DatabaseSchema['public']['Enums']['analysis_status'];
    error_message: string | null;
    created_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    user_id: string;
    contact_id?: string | null;
    opportunity_id?: string | null;
    conversation_id?: string | null;
    analysis_type: DatabaseSchema['public']['Enums']['analysis_type'];
    source_url: string;
    source_title?: string | null;
    input_data: Json;
    analysis_result: Json;
    confidence_score?: number | null;
    processing_time_ms?: number | null;
    model_version?: string | null;
    status?: DatabaseSchema['public']['Enums']['analysis_status'];
    error_message?: string | null;
    created_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    user_id?: string;
    contact_id?: string | null;
    opportunity_id?: string | null;
    conversation_id?: string | null;
    analysis_type?: DatabaseSchema['public']['Enums']['analysis_type'];
    source_url?: string;
    source_title?: string | null;
    input_data?: Json;
    analysis_result?: Json;
    confidence_score?: number | null;
    processing_time_ms?: number | null;
    model_version?: string | null;
    status?: DatabaseSchema['public']['Enums']['analysis_status'];
    error_message?: string | null;
    created_at?: string;
  };
};

export type AICache = {
  Row: {
    id: string;
    organization_id: string;
    cache_key: string;
    input_hash: string;
    analysis_type: string;
    source_similarity: number | null;
    cached_result: Json;
    hit_count: number;
    last_accessed_at: string;
    expires_at: string;
    created_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    cache_key: string;
    input_hash: string;
    analysis_type: string;
    source_similarity?: number | null;
    cached_result: Json;
    hit_count?: number;
    last_accessed_at?: string;
    expires_at?: string;
    created_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    cache_key?: string;
    input_hash?: string;
    analysis_type?: string;
    source_similarity?: number | null;
    cached_result?: Json;
    hit_count?: number;
    last_accessed_at?: string;
    expires_at?: string;
    created_at?: string;
  };
};

export type Activity = {
  Row: {
    id: string;
    organization_id: string;
    user_id: string | null;
    contact_id: string | null;
    opportunity_id: string | null;
    conversation_id: string | null;
    activity_type: string;
    title: string;
    description: string | null;
    metadata: Json;
    created_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    user_id?: string | null;
    contact_id?: string | null;
    opportunity_id?: string | null;
    conversation_id?: string | null;
    activity_type: string;
    title: string;
    description?: string | null;
    metadata?: Json;
    created_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    user_id?: string | null;
    contact_id?: string | null;
    opportunity_id?: string | null;
    conversation_id?: string | null;
    activity_type?: string;
    title?: string;
    description?: string | null;
    metadata?: Json;
    created_at?: string;
  };
};

export type WebhookLog = {
  Row: {
    id: string;
    organization_id: string;
    webhook_type: string;
    endpoint: string;
    method: string;
    headers: Json | null;
    payload: Json | null;
    response_status: number | null;
    response_body: Json | null;
    processing_time_ms: number | null;
    error_message: string | null;
    created_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    webhook_type: string;
    endpoint: string;
    method: string;
    headers?: Json | null;
    payload?: Json | null;
    response_status?: number | null;
    response_body?: Json | null;
    processing_time_ms?: number | null;
    error_message?: string | null;
    created_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    webhook_type?: string;
    endpoint?: string;
    method?: string;
    headers?: Json | null;
    payload?: Json | null;
    response_status?: number | null;
    response_body?: Json | null;
    processing_time_ms?: number | null;
    error_message?: string | null;
    created_at?: string;
  };
};

export type AnalyticsDaily = {
  Row: {
    id: string;
    organization_id: string;
    date: string;
    metrics: Json;
    created_at: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    date: string;
    metrics?: Json;
    created_at?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    date?: string;
    metrics?: Json;
    created_at?: string;
  };
};

export type MetricsRealtime = {
  Row: {
    id: string;
    organization_id: string;
    metric_name: string;
    metric_value: number;
    dimensions: Json;
    timestamp: string;
  };
  Insert: {
    id?: string;
    organization_id: string;
    metric_name: string;
    metric_value: number;
    dimensions?: Json;
    timestamp?: string;
  };
  Update: {
    id?: string;
    organization_id?: string;
    metric_name?: string;
    metric_value?: number;
    dimensions?: Json;
    timestamp?: string;
  };
};

// =============================================
// UTILITY TYPES
// =============================================

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Database = DatabaseSchema;

// Chrome Extension specific types
export interface ChromeExtensionAnalysisRequest {
  accion: DatabaseSchema['public']['Enums']['analysis_type'];
  url_completa: string;
  titulo_pagina: string;
  timestamp: string;
  user_agent: string;
  enableStreaming?: boolean;
}

export interface ChromeExtensionAnalysisResponse {
  success: boolean;
  data?: string | Json;
  error?: string;
  timestamp?: string;
  streaming?: boolean;
  complete?: boolean;
  fromCache?: boolean;
}

// WhatsApp Integration types
export interface EvolutionAPIWebhookPayload {
  instanceName: string;
  event: string;
  data: {
    messageId?: string;
    from?: string;
    to?: string;
    body?: string;
    messageType?: DatabaseSchema['public']['Enums']['message_type'];
    timestamp?: number;
    status?: DatabaseSchema['public']['Enums']['message_status'];
  };
}

// Analytics types
export interface DailyMetrics {
  messages_sent: number;
  messages_received: number;
  new_contacts: number;
  active_conversations: number;
  analyses_performed: number;
  opportunities_created: number;
  opportunities_closed: number;
  cache_hit_rate: number;
}

export interface RealtimeMetric {
  name: string;
  value: number;
  dimensions?: Record<string, string | number>;
  timestamp?: Date;
}

// Migration validation types
export interface MigrationValidationResult {
  check_name: string;
  status: 'PASS' | 'FAIL';
  count_result: number;
  details: string;
}

// =============================================
// API CLIENT TYPES
// =============================================

export interface SupabaseClientConfig {
  url: string;
  anonKey: string;
  serviceKey?: string;
}

export interface DatabaseOperationResult<T = any> {
  data: T | null;
  error: Error | null;
  count?: number | null;
}

// RLS Context
export interface RLSContext {
  user_id: string;
  organization_id: string;
  role: DatabaseSchema['public']['Enums']['user_role'];
  permissions: string[];
}

export default DatabaseSchema;