-- Existing MySQL 8 installations only. Apply once with writes paused.
-- Preserve role names and order, including legacy owner memberships.
ALTER TABLE super_admin_accounts
    ADD COLUMN singleton_key TINYINT GENERATED ALWAYS AS (1) STORED,
    ADD COLUMN session_hash CHAR(64) NULL,
    ADD UNIQUE KEY uq_single_super_admin (singleton_key);

SELECT COLUMN_TYPE INTO @roles FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='tenant_membership_roles' AND COLUMN_NAME='role_code';
SET @roles = IF(LOCATE(QUOTE('superadmin'), @roles), @roles,
    CONCAT(LEFT(@roles,CHAR_LENGTH(@roles)-1), ',', QUOTE('superadmin'), ')'));
SET @ddl = CONCAT('ALTER TABLE tenant_membership_roles MODIFY role_code ', @roles, ' NOT NULL');
PREPARE change_roles FROM @ddl;
EXECUTE change_roles;
DEALLOCATE PREPARE change_roles;

ALTER TABLE tenant_membership_roles
    ADD COLUMN superadmin_key TINYINT GENERATED ALWAYS AS (IF(role_code='superadmin',1,NULL)) STORED,
    ADD UNIQUE KEY uq_single_super_role (superadmin_key);
