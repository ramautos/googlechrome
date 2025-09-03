-- =============================================
-- APP CLOUDE CRM - SUPABASE SCHEMA DESIGN
-- Multi-tenant Chrome Extension CRM with WhatsApp Integration
-- =============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- =============================================
-- CORE MULTI-TENANT ARCHITECTURE
-- =============================================

-- Organizations (Multi-tenant root)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE,
    subscription_tier VARCHAR(50) DEFAULT 'basic' CHECK (subscription_tier IN ('basic', 'pro', 'enterprise')),
    max_users INTEGER DEFAULT 5,
    max_instances INTEGER DEFAULT 3,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL
);

-- Users (Multi-tenant users)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'agent' CHECK (role IN ('admin', 'manager', 'agent', 'viewer')),
    permissions JSONB DEFAULT '[]',
    last_login_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(organization_id, email)
);

-- =============================================
-- WHATSAPP INTEGRATION LAYER
-- =============================================

-- WhatsApp Instances (Evolution API instances)
CREATE TABLE whatsapp_instances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    instance_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(20),
    display_name VARCHAR(255),
    status VARCHAR(50) DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'connecting', 'error')),
    qr_code TEXT,
    qr_generated_at TIMESTAMPTZ,
    evolution_instance_id VARCHAR(100),
    evolution_config JSONB DEFAULT '{}',
    webhook_url TEXT,
    last_connected_at TIMESTAMPTZ,
    connection_errors INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(organization_id, instance_name),
    UNIQUE(phone_number) WHERE phone_number IS NOT NULL
);

-- WhatsApp Conversations
CREATE TABLE whatsapp_conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    instance_id UUID NOT NULL REFERENCES whatsapp_instances(id) ON DELETE CASCADE,
    contact_phone VARCHAR(20) NOT NULL,
    contact_name VARCHAR(255),
    conversation_status VARCHAR(50) DEFAULT 'active' CHECK (conversation_status IN ('active', 'archived', 'blocked')),
    last_message_at TIMESTAMPTZ,
    last_message_preview TEXT,
    unread_count INTEGER DEFAULT 0,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(instance_id, contact_phone)
);

-- WhatsApp Messages
CREATE TABLE whatsapp_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    conversation_id UUID NOT NULL REFERENCES whatsapp_conversations(id) ON DELETE CASCADE,
    message_id VARCHAR(255), -- Evolution API message ID
    direction VARCHAR(20) NOT NULL CHECK (direction IN ('inbound', 'outbound')),
    message_type VARCHAR(50) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'document', 'audio', 'video', 'location', 'contact')),
    content TEXT,
    media_url TEXT,
    media_type VARCHAR(100),
    sender_phone VARCHAR(20),
    sender_name VARCHAR(255),
    timestamp TIMESTAMPTZ NOT NULL,
    status VARCHAR(50) DEFAULT 'sent' CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'failed')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(message_id) WHERE message_id IS NOT NULL
);

-- =============================================
-- CRM CORE ENTITIES
-- =============================================

-- CRM Contacts
CREATE TABLE crm_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    name VARCHAR(255) NOT NULL,
    company VARCHAR(255),
    position VARCHAR(255),
    source VARCHAR(100), -- website, whatsapp, referral, etc.
    tags TEXT[] DEFAULT '{}',
    custom_fields JSONB DEFAULT '{}',
    lead_score INTEGER DEFAULT 0,
    lifecycle_stage VARCHAR(50) DEFAULT 'lead' CHECK (lifecycle_stage IN ('lead', 'prospect', 'customer', 'inactive')),
    assigned_to UUID REFERENCES users(id),
    last_contacted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(organization_id, phone)
);

-- CRM Opportunities
CREATE TABLE crm_opportunities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    contact_id UUID NOT NULL REFERENCES crm_contacts(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    value DECIMAL(15,2),
    currency VARCHAR(3) DEFAULT 'USD',
    stage VARCHAR(100) NOT NULL,
    probability INTEGER DEFAULT 0 CHECK (probability >= 0 AND probability <= 100),
    expected_close_date DATE,
    actual_close_date DATE,
    status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'won', 'lost', 'cancelled')),
    assigned_to UUID REFERENCES users(id),
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- AI ANALYSIS & INSIGHTS
-- =============================================

-- AI Analyses (Chrome Extension Results)
CREATE TABLE ai_analyses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    contact_id UUID REFERENCES crm_contacts(id),
    opportunity_id UUID REFERENCES crm_opportunities(id),
    conversation_id UUID REFERENCES whatsapp_conversations(id),
    analysis_type VARCHAR(50) NOT NULL CHECK (analysis_type IN ('resumir', 'speech_de_venta', 'sentiment', 'intent', 'custom')),
    source_url TEXT NOT NULL,
    source_title TEXT,
    input_data JSONB NOT NULL,
    analysis_result JSONB NOT NULL,
    confidence_score DECIMAL(4,3), -- 0.000 to 1.000
    processing_time_ms INTEGER,
    model_version VARCHAR(50),
    status VARCHAR(50) DEFAULT 'completed' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Cache (Performance optimization)
CREATE TABLE ai_cache (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    cache_key VARCHAR(255) NOT NULL,
    input_hash VARCHAR(64) NOT NULL, -- SHA256 of input data
    analysis_type VARCHAR(50) NOT NULL,
    source_similarity DECIMAL(4,3), -- For fuzzy matching
    cached_result JSONB NOT NULL,
    hit_count INTEGER DEFAULT 1,
    last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(organization_id, cache_key, input_hash)
);

-- =============================================
-- ACTIVITY & TRACKING
-- =============================================

-- Activities (Unified activity log)
CREATE TABLE activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    contact_id UUID REFERENCES crm_contacts(id),
    opportunity_id UUID REFERENCES crm_opportunities(id),
    conversation_id UUID REFERENCES whatsapp_conversations(id),
    activity_type VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Webhooks Log
CREATE TABLE webhook_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    webhook_type VARCHAR(100) NOT NULL, -- evolution, ghl, chrome_extension
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    headers JSONB,
    payload JSONB,
    response_status INTEGER,
    response_body JSONB,
    processing_time_ms INTEGER,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ANALYTICS & REPORTING
-- =============================================

-- Daily Analytics Summary
CREATE TABLE analytics_daily (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    metrics JSONB NOT NULL DEFAULT '{
        "messages_sent": 0,
        "messages_received": 0,
        "new_contacts": 0,
        "active_conversations": 0,
        "analyses_performed": 0,
        "opportunities_created": 0,
        "opportunities_closed": 0,
        "cache_hit_rate": 0.0
    }',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(organization_id, date)
);

-- Real-time Metrics (For dashboards)
CREATE TABLE metrics_realtime (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    metric_name VARCHAR(100) NOT NULL,
    metric_value DECIMAL(15,4) NOT NULL,
    dimensions JSONB DEFAULT '{}',
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    
    -- Expire after 24 hours
    CONSTRAINT metrics_realtime_ttl CHECK (timestamp > NOW() - INTERVAL '24 hours')
);

-- =============================================
-- PERFORMANCE INDEXES
-- =============================================

-- Organizations
CREATE INDEX idx_organizations_domain ON organizations(domain) WHERE domain IS NOT NULL;
CREATE INDEX idx_organizations_active ON organizations(id) WHERE deleted_at IS NULL;

-- Users
CREATE INDEX idx_users_org_email ON users(organization_id, email);
CREATE INDEX idx_users_org_active ON users(organization_id) WHERE is_active = true;
CREATE INDEX idx_users_last_login ON users(last_login_at) WHERE last_login_at IS NOT NULL;

-- WhatsApp Instances
CREATE INDEX idx_whatsapp_instances_org ON whatsapp_instances(organization_id);
CREATE INDEX idx_whatsapp_instances_status ON whatsapp_instances(organization_id, status);
CREATE INDEX idx_whatsapp_instances_phone ON whatsapp_instances(phone_number) WHERE phone_number IS NOT NULL;

-- WhatsApp Conversations
CREATE INDEX idx_whatsapp_conversations_instance ON whatsapp_conversations(instance_id);
CREATE INDEX idx_whatsapp_conversations_contact ON whatsapp_conversations(contact_phone);
CREATE INDEX idx_whatsapp_conversations_last_message ON whatsapp_conversations(last_message_at DESC);
CREATE INDEX idx_whatsapp_conversations_unread ON whatsapp_conversations(organization_id) WHERE unread_count > 0;

-- WhatsApp Messages
CREATE INDEX idx_whatsapp_messages_conversation ON whatsapp_messages(conversation_id, timestamp DESC);
CREATE INDEX idx_whatsapp_messages_direction ON whatsapp_messages(organization_id, direction, timestamp DESC);
CREATE INDEX idx_whatsapp_messages_sender ON whatsapp_messages(sender_phone, timestamp DESC);
CREATE INDEX idx_whatsapp_messages_content_gin ON whatsapp_messages USING gin(to_tsvector('spanish', content));

-- CRM Contacts
CREATE INDEX idx_crm_contacts_org_phone ON crm_contacts(organization_id, phone);
CREATE INDEX idx_crm_contacts_email ON crm_contacts(email) WHERE email IS NOT NULL;
CREATE INDEX idx_crm_contacts_assigned ON crm_contacts(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_crm_contacts_stage ON crm_contacts(organization_id, lifecycle_stage);
CREATE INDEX idx_crm_contacts_score ON crm_contacts(organization_id, lead_score DESC);
CREATE INDEX idx_crm_contacts_search_gin ON crm_contacts USING gin(to_tsvector('spanish', name || ' ' || COALESCE(company, '')));

-- CRM Opportunities
CREATE INDEX idx_crm_opportunities_contact ON crm_opportunities(contact_id);
CREATE INDEX idx_crm_opportunities_stage ON crm_opportunities(organization_id, stage, status);
CREATE INDEX idx_crm_opportunities_assigned ON crm_opportunities(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_crm_opportunities_value ON crm_opportunities(organization_id, value DESC) WHERE status = 'open';
CREATE INDEX idx_crm_opportunities_close_date ON crm_opportunities(expected_close_date) WHERE status = 'open';

-- AI Analyses
CREATE INDEX idx_ai_analyses_org_user ON ai_analyses(organization_id, user_id);
CREATE INDEX idx_ai_analyses_type ON ai_analyses(organization_id, analysis_type, created_at DESC);
CREATE INDEX idx_ai_analyses_contact ON ai_analyses(contact_id) WHERE contact_id IS NOT NULL;
CREATE INDEX idx_ai_analyses_conversation ON ai_analyses(conversation_id) WHERE conversation_id IS NOT NULL;

-- AI Cache
CREATE INDEX idx_ai_cache_lookup ON ai_cache(organization_id, cache_key, input_hash);
CREATE INDEX idx_ai_cache_similarity ON ai_cache(organization_id, analysis_type, source_similarity DESC);
CREATE INDEX idx_ai_cache_expires ON ai_cache(expires_at) WHERE expires_at > NOW();

-- Activities
CREATE INDEX idx_activities_org_created ON activities(organization_id, created_at DESC);
CREATE INDEX idx_activities_user ON activities(user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX idx_activities_contact ON activities(contact_id, created_at DESC) WHERE contact_id IS NOT NULL;
CREATE INDEX idx_activities_type ON activities(organization_id, activity_type, created_at DESC);

-- Webhook Logs
CREATE INDEX idx_webhook_logs_org_created ON webhook_logs(organization_id, created_at DESC);
CREATE INDEX idx_webhook_logs_type ON webhook_logs(webhook_type, created_at DESC);
CREATE INDEX idx_webhook_logs_status ON webhook_logs(response_status, created_at DESC) WHERE response_status >= 400;

-- Analytics
CREATE INDEX idx_analytics_daily_org_date ON analytics_daily(organization_id, date DESC);
CREATE INDEX idx_metrics_realtime_org ON metrics_realtime(organization_id, metric_name, timestamp DESC);

-- Cleanup expired metrics automatically
CREATE INDEX idx_metrics_realtime_cleanup ON metrics_realtime(timestamp) WHERE timestamp <= NOW() - INTERVAL '24 hours';

-- =============================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE metrics_realtime ENABLE ROW LEVEL SECURITY;

-- Helper function to get user's organization
CREATE OR REPLACE FUNCTION get_user_organization_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT organization_id
        FROM users
        WHERE id = auth.uid()
        AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Organizations: Only members can see their org
CREATE POLICY "org_members_own_organization" ON organizations
    FOR ALL USING (id = get_user_organization_id());

-- Users: Only see users from same org
CREATE POLICY "users_same_organization" ON users
    FOR ALL USING (organization_id = get_user_organization_id());

-- WhatsApp Instances: Organization isolation
CREATE POLICY "instances_organization_isolation" ON whatsapp_instances
    FOR ALL USING (organization_id = get_user_organization_id());

-- WhatsApp Conversations: Organization isolation
CREATE POLICY "conversations_organization_isolation" ON whatsapp_conversations
    FOR ALL USING (organization_id = get_user_organization_id());

-- WhatsApp Messages: Organization isolation
CREATE POLICY "messages_organization_isolation" ON whatsapp_messages
    FOR ALL USING (organization_id = get_user_organization_id());

-- CRM Contacts: Organization isolation with user assignment
CREATE POLICY "contacts_organization_isolation" ON crm_contacts
    FOR ALL USING (
        organization_id = get_user_organization_id()
        AND (
            assigned_to IS NULL
            OR assigned_to = auth.uid()
            OR EXISTS (
                SELECT 1 FROM users 
                WHERE id = auth.uid() 
                AND organization_id = get_user_organization_id()
                AND role IN ('admin', 'manager')
            )
        )
    );

-- CRM Opportunities: Organization isolation with user assignment
CREATE POLICY "opportunities_organization_isolation" ON crm_opportunities
    FOR ALL USING (
        organization_id = get_user_organization_id()
        AND (
            assigned_to IS NULL
            OR assigned_to = auth.uid()
            OR created_by = auth.uid()
            OR EXISTS (
                SELECT 1 FROM users 
                WHERE id = auth.uid() 
                AND organization_id = get_user_organization_id()
                AND role IN ('admin', 'manager')
            )
        )
    );

-- AI Analyses: Organization isolation
CREATE POLICY "analyses_organization_isolation" ON ai_analyses
    FOR ALL USING (organization_id = get_user_organization_id());

-- AI Cache: Organization isolation
CREATE POLICY "cache_organization_isolation" ON ai_cache
    FOR ALL USING (organization_id = get_user_organization_id());

-- Activities: Organization isolation with privacy
CREATE POLICY "activities_organization_privacy" ON activities
    FOR ALL USING (
        organization_id = get_user_organization_id()
        AND (
            user_id = auth.uid()
            OR contact_id IN (
                SELECT id FROM crm_contacts 
                WHERE organization_id = get_user_organization_id()
                AND (assigned_to IS NULL OR assigned_to = auth.uid())
            )
            OR EXISTS (
                SELECT 1 FROM users 
                WHERE id = auth.uid() 
                AND organization_id = get_user_organization_id()
                AND role IN ('admin', 'manager')
            )
        )
    );

-- Webhook Logs: Admin/Manager only
CREATE POLICY "webhook_logs_admin_only" ON webhook_logs
    FOR ALL USING (
        organization_id = get_user_organization_id()
        AND EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND organization_id = get_user_organization_id()
            AND role IN ('admin', 'manager')
        )
    );

-- Analytics: Organization isolation
CREATE POLICY "analytics_organization_isolation" ON analytics_daily
    FOR ALL USING (organization_id = get_user_organization_id());

CREATE POLICY "metrics_organization_isolation" ON metrics_realtime
    FOR ALL USING (organization_id = get_user_organization_id());

-- =============================================
-- TRIGGERS FOR AUTOMATION
-- =============================================

-- Update timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to relevant tables
CREATE TRIGGER organizations_updated_at BEFORE UPDATE ON organizations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER whatsapp_instances_updated_at BEFORE UPDATE ON whatsapp_instances FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER whatsapp_conversations_updated_at BEFORE UPDATE ON whatsapp_conversations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER crm_contacts_updated_at BEFORE UPDATE ON crm_contacts FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER crm_opportunities_updated_at BEFORE UPDATE ON crm_opportunities FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-create contact from WhatsApp conversation
CREATE OR REPLACE FUNCTION auto_create_contact_from_conversation()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create if contact doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM crm_contacts 
        WHERE organization_id = NEW.organization_id 
        AND phone = NEW.contact_phone
    ) THEN
        INSERT INTO crm_contacts (
            organization_id,
            phone,
            name,
            source,
            lifecycle_stage,
            created_at
        ) VALUES (
            NEW.organization_id,
            NEW.contact_phone,
            COALESCE(NEW.contact_name, NEW.contact_phone),
            'whatsapp',
            'lead',
            NEW.created_at
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_create_contact_trigger
    AFTER INSERT ON whatsapp_conversations
    FOR EACH ROW
    EXECUTE FUNCTION auto_create_contact_from_conversation();

-- Update conversation last message
CREATE OR REPLACE FUNCTION update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE whatsapp_conversations SET
        last_message_at = NEW.timestamp,
        last_message_preview = LEFT(NEW.content, 100),
        unread_count = CASE 
            WHEN NEW.direction = 'inbound' THEN unread_count + 1 
            ELSE unread_count 
        END,
        updated_at = NOW()
    WHERE id = NEW.conversation_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_conversation_trigger
    AFTER INSERT ON whatsapp_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_conversation_last_message();

-- Daily analytics aggregation
CREATE OR REPLACE FUNCTION aggregate_daily_analytics()
RETURNS TRIGGER AS $$
DECLARE
    target_date DATE := DATE(NEW.created_at);
    org_id UUID := NEW.organization_id;
BEGIN
    -- Upsert daily analytics
    INSERT INTO analytics_daily (organization_id, date, metrics)
    VALUES (
        org_id,
        target_date,
        '{
            "messages_sent": 0,
            "messages_received": 0,
            "new_contacts": 0,
            "active_conversations": 0,
            "analyses_performed": 0,
            "opportunities_created": 0,
            "opportunities_closed": 0,
            "cache_hit_rate": 0.0
        }'::jsonb
    )
    ON CONFLICT (organization_id, date)
    DO NOTHING;

    -- Update specific metric based on table
    IF TG_TABLE_NAME = 'whatsapp_messages' THEN
        UPDATE analytics_daily SET
            metrics = jsonb_set(
                metrics,
                CASE WHEN NEW.direction = 'outbound' THEN '{messages_sent}' ELSE '{messages_received}' END,
                ((metrics->>(CASE WHEN NEW.direction = 'outbound' THEN 'messages_sent' ELSE 'messages_received' END))::int + 1)::text::jsonb
            )
        WHERE organization_id = org_id AND date = target_date;
    END IF;

    IF TG_TABLE_NAME = 'crm_contacts' THEN
        UPDATE analytics_daily SET
            metrics = jsonb_set(
                metrics,
                '{new_contacts}',
                ((metrics->>'new_contacts')::int + 1)::text::jsonb
            )
        WHERE organization_id = org_id AND date = target_date;
    END IF;

    IF TG_TABLE_NAME = 'ai_analyses' THEN
        UPDATE analytics_daily SET
            metrics = jsonb_set(
                metrics,
                '{analyses_performed}',
                ((metrics->>'analyses_performed')::int + 1)::text::jsonb
            )
        WHERE organization_id = org_id AND date = target_date;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply analytics triggers
CREATE TRIGGER analytics_messages_trigger
    AFTER INSERT ON whatsapp_messages
    FOR EACH ROW
    EXECUTE FUNCTION aggregate_daily_analytics();

CREATE TRIGGER analytics_contacts_trigger
    AFTER INSERT ON crm_contacts
    FOR EACH ROW
    EXECUTE FUNCTION aggregate_daily_analytics();

CREATE TRIGGER analytics_analyses_trigger
    AFTER INSERT ON ai_analyses
    FOR EACH ROW
    EXECUTE FUNCTION aggregate_daily_analytics();

-- =============================================
-- CLEANUP & MAINTENANCE
-- =============================================

-- Function to cleanup expired cache entries
CREATE OR REPLACE FUNCTION cleanup_expired_cache()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM ai_cache WHERE expires_at <= NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function to cleanup old webhook logs (keep 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_webhook_logs()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM webhook_logs WHERE created_at <= NOW() - INTERVAL '30 days';
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function to cleanup old realtime metrics
CREATE OR REPLACE FUNCTION cleanup_old_metrics()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM metrics_realtime WHERE timestamp <= NOW() - INTERVAL '24 hours';
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

COMMENT ON SCHEMA public IS 'APP CLOUDE CRM - Multi-tenant Chrome Extension CRM with WhatsApp Integration and AI Analysis';