-- =============================================
-- DATABASE PERFORMANCE TESTS
-- APP CLOUDE CRM - Supabase Schema Validation
-- =============================================

-- Test data generation for performance validation
BEGIN;

-- =============================================
-- GENERATE TEST DATA
-- =============================================

-- Test organizations
INSERT INTO organizations (name, domain, subscription_tier, max_users, max_instances) VALUES
('Test Org 1', 'test1.cloude.es', 'enterprise', 100, 20),
('Test Org 2', 'test2.cloude.es', 'pro', 50, 10),
('Test Org 3', 'test3.cloude.es', 'basic', 10, 3);

-- Test users (10 per org)
INSERT INTO users (organization_id, email, full_name, role)
SELECT 
    org.id,
    'user' || series.i || '@' || org.domain,
    'Test User ' || series.i,
    CASE 
        WHEN series.i = 1 THEN 'admin'
        WHEN series.i <= 3 THEN 'manager'
        ELSE 'agent'
    END
FROM organizations org
CROSS JOIN generate_series(1, 10) AS series(i);

-- Test WhatsApp instances (5 per org)
INSERT INTO whatsapp_instances (organization_id, instance_name, phone_number, display_name, status, created_by)
SELECT 
    org.id,
    'instance-' || org.id || '-' || series.i,
    '+1555000' || LPAD(series.i::text, 4, '0'),
    'Test Instance ' || series.i,
    CASE series.i % 3 
        WHEN 0 THEN 'connected'
        WHEN 1 THEN 'disconnected'
        ELSE 'connecting'
    END,
    u.id
FROM organizations org
CROSS JOIN generate_series(1, 5) AS series(i)
JOIN users u ON u.organization_id = org.id AND u.role = 'admin';

-- Test conversations (100 per instance)
INSERT INTO whatsapp_conversations (organization_id, instance_id, contact_phone, contact_name, conversation_status, unread_count)
SELECT 
    inst.organization_id,
    inst.id,
    '+1555' || LPAD((series.i)::text, 7, '0'),
    'Contact ' || series.i,
    CASE series.i % 4 
        WHEN 0 THEN 'archived'
        WHEN 1 THEN 'blocked'
        ELSE 'active'
    END,
    (series.i % 10)
FROM whatsapp_instances inst
CROSS JOIN generate_series(1, 100) AS series(i);

-- Test messages (50 per conversation = 125,000 total messages)
INSERT INTO whatsapp_messages (organization_id, conversation_id, direction, message_type, content, sender_phone, timestamp)
SELECT 
    conv.organization_id,
    conv.id,
    CASE series.i % 2 WHEN 0 THEN 'inbound' ELSE 'outbound' END,
    'text',
    'Test message content ' || series.i || ' - Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    conv.contact_phone,
    NOW() - (series.i || ' minutes')::interval
FROM whatsapp_conversations conv
CROSS JOIN generate_series(1, 50) AS series(i);

-- Test CRM contacts (auto-created from conversations via trigger)
-- Should be created automatically by trigger

-- Test opportunities (20% of contacts)
INSERT INTO crm_opportunities (organization_id, contact_id, title, description, value, stage, probability, assigned_to, created_by)
SELECT 
    c.organization_id,
    c.id,
    'Opportunity for ' || c.name,
    'Test opportunity description for contact ' || c.name,
    (RANDOM() * 10000)::decimal(15,2),
    CASE (RANDOM() * 4)::int 
        WHEN 0 THEN 'prospect'
        WHEN 1 THEN 'proposal'
        WHEN 2 THEN 'negotiation'
        ELSE 'closing'
    END,
    (RANDOM() * 100)::int,
    u.id,
    u.id
FROM crm_contacts c
JOIN users u ON u.organization_id = c.organization_id AND u.role IN ('agent', 'manager')
WHERE RANDOM() < 0.2; -- 20% of contacts get opportunities

-- Test AI analyses (10 per user)
INSERT INTO ai_analyses (organization_id, user_id, analysis_type, source_url, source_title, input_data, analysis_result, confidence_score, processing_time_ms, status)
SELECT 
    u.organization_id,
    u.id,
    CASE series.i % 3 
        WHEN 0 THEN 'resumir'
        WHEN 1 THEN 'speech_de_venta'
        ELSE 'sentiment'
    END,
    'https://example.com/page' || series.i,
    'Test Page ' || series.i,
    '{"url": "https://example.com/page' || series.i || '", "action": "test"}',
    '{"analysis": "Test analysis result", "confidence": 0.95, "summary": "This is a test analysis"}',
    (RANDOM() * 0.5 + 0.5)::decimal(4,3), -- Between 0.5 and 1.0
    (RANDOM() * 5000)::int, -- 0-5000ms
    'completed'
FROM users u
CROSS JOIN generate_series(1, 10) AS series(i);

COMMIT;

-- =============================================
-- PERFORMANCE TEST QUERIES
-- =============================================

-- Query 1: Organization dashboard (should be < 50ms)
EXPLAIN ANALYZE
SELECT 
    o.name,
    COUNT(DISTINCT u.id) as user_count,
    COUNT(DISTINCT wi.id) as instance_count,
    COUNT(DISTINCT wc.id) as conversation_count,
    COUNT(DISTINCT wm.id) FILTER (WHERE wm.created_at >= CURRENT_DATE) as messages_today
FROM organizations o
LEFT JOIN users u ON u.organization_id = o.id AND u.is_active = true
LEFT JOIN whatsapp_instances wi ON wi.organization_id = o.id
LEFT JOIN whatsapp_conversations wc ON wc.organization_id = o.id AND wc.conversation_status = 'active'
LEFT JOIN whatsapp_messages wm ON wm.organization_id = o.id
WHERE o.id = (SELECT id FROM organizations LIMIT 1)
GROUP BY o.id, o.name;

-- Query 2: Recent conversations with unread messages (should be < 50ms)
EXPLAIN ANALYZE
SELECT 
    wc.id,
    wc.contact_name,
    wc.contact_phone,
    wc.last_message_at,
    wc.last_message_preview,
    wc.unread_count,
    wi.display_name as instance_name
FROM whatsapp_conversations wc
JOIN whatsapp_instances wi ON wi.id = wc.instance_id
WHERE wc.organization_id = (SELECT id FROM organizations LIMIT 1)
    AND wc.conversation_status = 'active'
    AND wc.unread_count > 0
ORDER BY wc.last_message_at DESC NULLS LAST
LIMIT 50;

-- Query 3: Message history for conversation (should be < 50ms)
EXPLAIN ANALYZE
SELECT 
    wm.id,
    wm.direction,
    wm.content,
    wm.timestamp,
    wm.status
FROM whatsapp_messages wm
WHERE wm.conversation_id = (SELECT id FROM whatsapp_conversations LIMIT 1)
ORDER BY wm.timestamp DESC
LIMIT 100;

-- Query 4: Contact search with full-text (should be < 100ms)
EXPLAIN ANALYZE
SELECT 
    c.id,
    c.name,
    c.phone,
    c.email,
    c.company,
    c.lead_score,
    c.lifecycle_stage
FROM crm_contacts c
WHERE c.organization_id = (SELECT id FROM organizations LIMIT 1)
    AND (
        to_tsvector('spanish', c.name || ' ' || COALESCE(c.company, '')) @@ plainto_tsquery('spanish', 'Test Contact')
        OR c.phone LIKE '%555000%'
        OR c.email ILIKE '%test%'
    )
ORDER BY c.lead_score DESC, c.created_at DESC
LIMIT 25;

-- Query 5: Analytics aggregation (should be < 100ms)
EXPLAIN ANALYZE
SELECT 
    DATE_TRUNC('day', wm.created_at) as day,
    COUNT(*) FILTER (WHERE wm.direction = 'inbound') as messages_received,
    COUNT(*) FILTER (WHERE wm.direction = 'outbound') as messages_sent,
    COUNT(DISTINCT wm.conversation_id) as active_conversations
FROM whatsapp_messages wm
WHERE wm.organization_id = (SELECT id FROM organizations LIMIT 1)
    AND wm.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY DATE_TRUNC('day', wm.created_at)
ORDER BY day DESC;

-- Query 6: AI analysis history with caching (should be < 50ms)
EXPLAIN ANALYZE
SELECT 
    aa.id,
    aa.analysis_type,
    aa.source_url,
    aa.confidence_score,
    aa.processing_time_ms,
    aa.created_at,
    u.full_name as analyst
FROM ai_analyses aa
JOIN users u ON u.id = aa.user_id
WHERE aa.organization_id = (SELECT id FROM organizations LIMIT 1)
    AND aa.status = 'completed'
    AND aa.created_at >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY aa.created_at DESC
LIMIT 50;

-- Query 7: Cache lookup performance (should be < 10ms)
EXPLAIN ANALYZE
SELECT 
    ac.cached_result,
    ac.source_similarity,
    ac.hit_count
FROM ai_cache ac
WHERE ac.organization_id = (SELECT id FROM organizations LIMIT 1)
    AND ac.analysis_type = 'resumir'
    AND ac.expires_at > NOW()
    AND ac.source_similarity >= 0.85
ORDER BY ac.source_similarity DESC, ac.last_accessed_at DESC
LIMIT 5;

-- Query 8: Opportunity pipeline (should be < 75ms)
EXPLAIN ANALYZE
SELECT 
    o.stage,
    COUNT(*) as opportunity_count,
    SUM(o.value) as total_value,
    AVG(o.probability) as avg_probability,
    COUNT(*) FILTER (WHERE o.expected_close_date <= CURRENT_DATE + INTERVAL '30 days') as closing_soon
FROM crm_opportunities o
WHERE o.organization_id = (SELECT id FROM organizations LIMIT 1)
    AND o.status = 'open'
GROUP BY o.stage
ORDER BY total_value DESC;

-- =============================================
-- RLS POLICY PERFORMANCE TESTS
-- =============================================

-- Test RLS policy performance (should be < 10ms overhead)
-- Create test user session context
SELECT set_config('request.jwt.claims', '{"sub":"user-test-id","org_id":"org-test-id"}', false);

-- Test 1: Organization isolation
EXPLAIN ANALYZE
SELECT COUNT(*) FROM whatsapp_messages 
WHERE created_at >= CURRENT_DATE - INTERVAL '1 day';

-- Test 2: User assignment filtering
EXPLAIN ANALYZE
SELECT COUNT(*) FROM crm_contacts 
WHERE lifecycle_stage = 'lead';

-- Test 3: Cross-table join with RLS
EXPLAIN ANALYZE
SELECT c.name, COUNT(wm.id) as message_count
FROM crm_contacts c
LEFT JOIN whatsapp_conversations wc ON wc.contact_phone = c.phone
LEFT JOIN whatsapp_messages wm ON wm.conversation_id = wc.id
GROUP BY c.id, c.name
LIMIT 10;

-- =============================================
-- INDEX EFFECTIVENESS ANALYSIS
-- =============================================

-- Check index usage statistics
SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes 
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

-- Check table statistics
SELECT 
    schemaname,
    tablename,
    n_tup_ins,
    n_tup_upd,
    n_tup_del,
    n_live_tup,
    n_dead_tup,
    seq_scan,
    seq_tup_read,
    idx_scan,
    idx_tup_fetch
FROM pg_stat_user_tables 
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;

-- =============================================
-- CLEANUP TEST DATA
-- =============================================

-- Function to cleanup test data
CREATE OR REPLACE FUNCTION cleanup_test_data()
RETURNS TEXT AS $$
DECLARE
    deleted_count INTEGER := 0;
BEGIN
    -- Delete in reverse dependency order
    DELETE FROM metrics_realtime WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    DELETE FROM analytics_daily WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM webhook_logs WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM activities WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM ai_cache WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM ai_analyses WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM crm_opportunities WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM crm_contacts WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM whatsapp_messages WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM whatsapp_conversations WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM whatsapp_instances WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM users WHERE organization_id IN (SELECT id FROM organizations WHERE domain LIKE 'test%.cloude.es');
    
    DELETE FROM organizations WHERE domain LIKE 'test%.cloude.es';
    
    RETURN 'Test data cleanup completed. Deleted rows from multiple tables.';
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- PERFORMANCE BENCHMARK RESULTS
-- =============================================

/*
EXPECTED PERFORMANCE BENCHMARKS:

Query Type                    | Target Time | Acceptable Time
----------------------------- | ----------- | ---------------
Organization Dashboard        | < 50ms      | < 100ms
Recent Conversations         | < 50ms      | < 100ms  
Message History              | < 50ms      | < 100ms
Contact Search (Full-text)   | < 100ms     | < 200ms
Analytics Aggregation        | < 100ms     | < 250ms
AI Analysis History          | < 50ms      | < 100ms
Cache Lookup                 | < 10ms      | < 25ms
Opportunity Pipeline         | < 75ms      | < 150ms

RLS Policy Overhead         | < 10ms      | < 25ms
Insert Operations           | < 25ms      | < 50ms
Update Operations           | < 25ms      | < 50ms
Delete Operations           | < 25ms      | < 50ms

INDEX REQUIREMENTS:
- Index scan ratio should be > 90% for frequently used tables
- Sequential scans should be < 10% of total scans
- Dead tuple ratio should be < 5%
- Cache hit ratio should be > 95%

SCALING EXPECTATIONS:
- 1M messages: All queries < 100ms
- 100K contacts: Search < 200ms
- 10K analyses: History < 50ms
- 1K concurrent users: Response time increase < 20%
*/

COMMENT ON FUNCTION cleanup_test_data IS 'Cleanup function for performance test data - use after testing';

-- Run this to execute tests:
-- SELECT cleanup_test_data();