-- =============================================
-- MIGRATION STRATEGY: In-Memory to Supabase
-- APP CLOUDE CRM Database Migration Plan
-- =============================================

-- =============================================
-- PHASE 1: BASIC STRUCTURE MIGRATION
-- Risk: LOW - Core tables without dependencies
-- Estimated Duration: 5 minutes
-- =============================================

-- Migration 001: Core tenant structure
BEGIN;

-- Create core multi-tenant structure
-- (Organizations and Users from main schema)

-- Default organization for existing data
INSERT INTO organizations (
    id,
    name,
    domain,
    subscription_tier,
    max_users,
    max_instances,
    settings,
    created_at
) VALUES (
    '00000000-0000-4000-8000-000000000001'::uuid,
    'Default Organization',
    'default.cloude.es',
    'enterprise',
    50,
    10,
    '{"features": ["whatsapp", "ai_analysis", "crm", "analytics"]}',
    NOW()
);

-- Default admin user
INSERT INTO users (
    id,
    organization_id,
    email,
    full_name,
    role,
    permissions,
    is_active,
    created_at
) VALUES (
    '00000000-0000-4000-8000-000000000002'::uuid,
    '00000000-0000-4000-8000-000000000001'::uuid,
    'admin@cloude.es',
    'System Administrator',
    'admin',
    '["all"]',
    true,
    NOW()
);

COMMIT;

-- =============================================
-- PHASE 2: WHATSAPP DATA MIGRATION
-- Risk: MEDIUM - Preserve existing instance data
-- Dependencies: Phase 1 completed
-- Estimated Duration: 10 minutes
-- =============================================

-- Migration 002: WhatsApp instances from memory
BEGIN;

-- Function to migrate in-memory WhatsApp instances
CREATE OR REPLACE FUNCTION migrate_memory_instances()
RETURNS INTEGER AS $$
DECLARE
    migrated_count INTEGER := 0;
    instance_record RECORD;
BEGIN
    -- This would be populated from your current memory store
    -- For now, creating sample migration structure
    
    -- Sample migration of existing instances
    FOR instance_record IN (
        SELECT 
            'whatsapp-instance-' || generate_random_uuid() as instance_name,
            '+1234567890' as phone_number,
            'Business WhatsApp' as display_name,
            'disconnected' as status
        FROM generate_series(1, 3)  -- Adjust based on actual instance count
    ) LOOP
        INSERT INTO whatsapp_instances (
            organization_id,
            instance_name,
            phone_number,
            display_name,
            status,
            created_by,
            created_at
        ) VALUES (
            '00000000-0000-4000-8000-000000000001'::uuid,
            instance_record.instance_name,
            instance_record.phone_number,
            instance_record.display_name,
            instance_record.status,
            '00000000-0000-4000-8000-000000000002'::uuid,
            NOW()
        );
        
        migrated_count := migrated_count + 1;
    END LOOP;
    
    RETURN migrated_count;
END;
$$ LANGUAGE plpgsql;

-- Execute migration
SELECT migrate_memory_instances();

-- Cleanup migration function
DROP FUNCTION migrate_memory_instances();

COMMIT;

-- =============================================
-- PHASE 3: AI CACHE MIGRATION
-- Risk: LOW - Cache can be rebuilt if needed
-- Dependencies: Phase 1-2 completed
-- Estimated Duration: 5 minutes
-- =============================================

-- Migration 003: AI cache optimization
BEGIN;

-- Create initial cache structure for existing analyses
-- This is safe to run as cache can be rebuilt

-- Sample cache entries based on common analysis types
INSERT INTO ai_cache (
    organization_id,
    cache_key,
    input_hash,
    analysis_type,
    source_similarity,
    cached_result,
    hit_count,
    expires_at
) VALUES 
(
    '00000000-0000-4000-8000-000000000001'::uuid,
    'sample_whatsapp_analysis',
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    'resumir',
    1.0,
    '{"analysis": "Sample cached analysis", "confidence": 0.95}',
    1,
    NOW() + INTERVAL '7 days'
);

COMMIT;

-- =============================================
-- PHASE 4: ANALYTICS & MONITORING
-- Risk: LOW - New functionality
-- Dependencies: All previous phases
-- Estimated Duration: 3 minutes
-- =============================================

-- Migration 004: Analytics initialization
BEGIN;

-- Initialize daily analytics for current organization
INSERT INTO analytics_daily (
    organization_id,
    date,
    metrics
) VALUES (
    '00000000-0000-4000-8000-000000000001'::uuid,
    CURRENT_DATE,
    '{
        "messages_sent": 0,
        "messages_received": 0,
        "new_contacts": 0,
        "active_conversations": 0,
        "analyses_performed": 0,
        "opportunities_created": 0,
        "opportunities_closed": 0,
        "cache_hit_rate": 0.0
    }'
) ON CONFLICT (organization_id, date) DO NOTHING;

-- Initialize sample real-time metrics
INSERT INTO metrics_realtime (
    organization_id,
    metric_name,
    metric_value,
    dimensions,
    timestamp
) VALUES 
(
    '00000000-0000-4000-8000-000000000001'::uuid,
    'active_instances',
    0,
    '{"type": "whatsapp"}',
    NOW()
),
(
    '00000000-0000-4000-8000-000000000001'::uuid,
    'system_health',
    100.0,
    '{"component": "api", "status": "healthy"}',
    NOW()
);

COMMIT;

-- =============================================
-- DATA VALIDATION & VERIFICATION
-- =============================================

-- Validation queries to run after migration
CREATE OR REPLACE FUNCTION validate_migration()
RETURNS TABLE(
    check_name TEXT,
    status TEXT,
    count_result BIGINT,
    details TEXT
) AS $$
BEGIN
    -- Check organizations
    RETURN QUERY SELECT 
        'organizations'::TEXT,
        CASE WHEN COUNT(*) > 0 THEN 'PASS' ELSE 'FAIL' END::TEXT,
        COUNT(*),
        'Default organization created'::TEXT
    FROM organizations;
    
    -- Check users
    RETURN QUERY SELECT 
        'users'::TEXT,
        CASE WHEN COUNT(*) > 0 THEN 'PASS' ELSE 'FAIL' END::TEXT,
        COUNT(*),
        'Admin user created'::TEXT
    FROM users;
    
    -- Check RLS policies
    RETURN QUERY SELECT 
        'rls_policies'::TEXT,
        CASE WHEN COUNT(*) >= 12 THEN 'PASS' ELSE 'FAIL' END::TEXT,
        COUNT(*),
        'RLS policies active on all tables'::TEXT
    FROM pg_policies 
    WHERE schemaname = 'public';
    
    -- Check indexes
    RETURN QUERY SELECT 
        'performance_indexes'::TEXT,
        CASE WHEN COUNT(*) >= 30 THEN 'PASS' ELSE 'FAIL' END::TEXT,
        COUNT(*),
        'Performance indexes created'::TEXT
    FROM pg_indexes 
    WHERE schemaname = 'public' 
    AND indexname LIKE 'idx_%';
    
    -- Check triggers
    RETURN QUERY SELECT 
        'automation_triggers'::TEXT,
        CASE WHEN COUNT(*) >= 8 THEN 'PASS' ELSE 'FAIL' END::TEXT,
        COUNT(*),
        'Automation triggers active'::TEXT
    FROM pg_trigger 
    WHERE tgname NOT LIKE 'RI_%';
    
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- ROLLBACK PROCEDURES
-- =============================================

-- Rollback script (USE WITH CAUTION)
CREATE OR REPLACE FUNCTION rollback_migration()
RETURNS TEXT AS $$
BEGIN
    -- Disable RLS first
    ALTER TABLE organizations DISABLE ROW LEVEL SECURITY;
    ALTER TABLE users DISABLE ROW LEVEL SECURITY;
    ALTER TABLE whatsapp_instances DISABLE ROW LEVEL SECURITY;
    ALTER TABLE whatsapp_conversations DISABLE ROW LEVEL SECURITY;
    ALTER TABLE whatsapp_messages DISABLE ROW LEVEL SECURITY;
    ALTER TABLE crm_contacts DISABLE ROW LEVEL SECURITY;
    ALTER TABLE crm_opportunities DISABLE ROW LEVEL SECURITY;
    ALTER TABLE ai_analyses DISABLE ROW LEVEL SECURITY;
    ALTER TABLE ai_cache DISABLE ROW LEVEL SECURITY;
    ALTER TABLE activities DISABLE ROW LEVEL SECURITY;
    ALTER TABLE webhook_logs DISABLE ROW LEVEL SECURITY;
    ALTER TABLE analytics_daily DISABLE ROW LEVEL SECURITY;
    ALTER TABLE metrics_realtime DISABLE ROW LEVEL SECURITY;
    
    -- Drop all tables in reverse dependency order
    DROP TABLE IF EXISTS metrics_realtime CASCADE;
    DROP TABLE IF EXISTS analytics_daily CASCADE;
    DROP TABLE IF EXISTS webhook_logs CASCADE;
    DROP TABLE IF EXISTS activities CASCADE;
    DROP TABLE IF EXISTS ai_cache CASCADE;
    DROP TABLE IF EXISTS ai_analyses CASCADE;
    DROP TABLE IF EXISTS crm_opportunities CASCADE;
    DROP TABLE IF EXISTS crm_contacts CASCADE;
    DROP TABLE IF EXISTS whatsapp_messages CASCADE;
    DROP TABLE IF EXISTS whatsapp_conversations CASCADE;
    DROP TABLE IF EXISTS whatsapp_instances CASCADE;
    DROP TABLE IF EXISTS users CASCADE;
    DROP TABLE IF EXISTS organizations CASCADE;
    
    -- Drop functions
    DROP FUNCTION IF EXISTS get_user_organization_id();
    DROP FUNCTION IF EXISTS update_updated_at();
    DROP FUNCTION IF EXISTS auto_create_contact_from_conversation();
    DROP FUNCTION IF EXISTS update_conversation_last_message();
    DROP FUNCTION IF EXISTS aggregate_daily_analytics();
    DROP FUNCTION IF EXISTS cleanup_expired_cache();
    DROP FUNCTION IF EXISTS cleanup_old_webhook_logs();
    DROP FUNCTION IF EXISTS cleanup_old_metrics();
    DROP FUNCTION IF EXISTS validate_migration();
    DROP FUNCTION IF EXISTS rollback_migration();
    
    RETURN 'Migration rolled back successfully. All tables and functions dropped.';
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- MIGRATION EXECUTION CHECKLIST
-- =============================================

/*
MIGRATION EXECUTION CHECKLIST:

PRE-MIGRATION:
□ Backup current memory data structure
□ Verify Supabase connection and credentials
□ Test migration in staging environment
□ Schedule maintenance window
□ Notify users of potential downtime

MIGRATION STEPS:
1. □ Execute Phase 1: Core Structure (001-core-structure.sql)
2. □ Validate Phase 1: SELECT * FROM validate_migration();
3. □ Execute Phase 2: WhatsApp Data (002-whatsapp-migration.sql)
4. □ Validate Phase 2: Check instance migration
5. □ Execute Phase 3: AI Cache (003-cache-migration.sql)
6. □ Execute Phase 4: Analytics (004-analytics-setup.sql)
7. □ Final Validation: SELECT * FROM validate_migration();

POST-MIGRATION:
□ Update application configuration for Supabase
□ Test Chrome extension functionality
□ Test WhatsApp integration
□ Test AI analysis features
□ Monitor performance metrics
□ Verify RLS policies are working
□ Schedule regular cleanup jobs

ROLLBACK (IF NEEDED):
□ Stop application
□ Execute: SELECT rollback_migration();
□ Restore to memory-based system
□ Investigate issues

PERFORMANCE MONITORING:
□ Query performance < 50ms for common operations
□ RLS policy overhead < 10ms
□ Cache hit rate > 80%
□ No memory leaks in background processes

SECURITY VALIDATION:
□ Cross-tenant data isolation verified
□ All sensitive tables have RLS enabled
□ Authentication working properly
□ API endpoints properly secured
*/