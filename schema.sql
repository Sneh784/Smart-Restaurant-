CREATE DATABASE IF NOT EXISTS smart_restaurant
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE smart_restaurant;

-- Tenant-owned records include tenant_id; composite foreign keys prevent
-- relationships from crossing tenant boundaries.

CREATE TABLE tenants (
    tenant_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_name VARCHAR(160) NOT NULL,
    tenant_slug VARCHAR(120) NOT NULL,
    status ENUM('trial', 'active', 'suspended', 'closed') NOT NULL DEFAULT 'trial',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id),
    UNIQUE KEY uq_tenants_slug (tenant_slug)
) ENGINE=InnoDB;

CREATE TABLE users (
    user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(32) NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    avatar_url VARCHAR(2048) NULL,
    status ENUM('active', 'inactive', 'locked') NOT NULL DEFAULT 'active',
    email_verified_at DATETIME NULL,
    last_login_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_email (email),
    UNIQUE KEY uq_users_phone (phone),
    KEY idx_users_status (status)
) ENGINE=InnoDB;

CREATE TABLE super_admin_accounts (
    user_id BIGINT UNSIGNED NOT NULL,
    singleton_key TINYINT GENERATED ALWAYS AS (1) STORED,
    session_hash CHAR(64) NULL,
    UNIQUE KEY uq_single_super_admin (singleton_key),
    granted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_super_admin_user FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tenant_memberships (
    membership_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    status ENUM('invited', 'active', 'suspended', 'removed') NOT NULL DEFAULT 'invited',
    joined_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (membership_id),
    UNIQUE KEY uq_membership_tenant_user (tenant_id, user_id),
    UNIQUE KEY uq_membership_tenant_id (tenant_id, membership_id),
    KEY idx_membership_user (user_id),
    KEY idx_membership_tenant_status (tenant_id, status),
    CONSTRAINT fk_membership_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_membership_user FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tenant_membership_roles (
    tenant_id BIGINT UNSIGNED NOT NULL,
    membership_id BIGINT UNSIGNED NOT NULL,
    role_code ENUM('admin', 'manager', 'kitchen_staff', 'cashier', 'owner', 'superadmin') NOT NULL,
    superadmin_key TINYINT GENERATED ALWAYS AS (IF(role_code='superadmin',1,NULL)) STORED,
    UNIQUE KEY uq_single_super_role (superadmin_key),
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, membership_id, role_code),
    KEY idx_membership_roles_role (tenant_id, role_code),
    CONSTRAINT fk_membership_role_membership FOREIGN KEY (tenant_id, membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE restaurant_profiles (
    tenant_id BIGINT UNSIGNED NOT NULL,
    display_name VARCHAR(160) NOT NULL,
    legal_name VARCHAR(200) NULL,
    description TEXT NULL,
    email VARCHAR(254) NULL,
    phone VARCHAR(32) NULL,
    website_url VARCHAR(2048) NULL,
    logo_url VARCHAR(2048) NULL,
    default_currency CHAR(3) NOT NULL DEFAULT 'USD',
    timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
    tax_registration_number VARCHAR(80) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id),
    CONSTRAINT fk_restaurant_profile_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE branches (
    branch_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_code VARCHAR(40) NOT NULL,
    branch_name VARCHAR(160) NOT NULL,
    phone VARCHAR(32) NULL,
    email VARCHAR(254) NULL,
    address_line_1 VARCHAR(200) NULL,
    address_line_2 VARCHAR(200) NULL,
    city VARCHAR(100) NULL,
    region VARCHAR(100) NULL,
    postal_code VARCHAR(24) NULL,
    country_code CHAR(2) NULL,
    timezone VARCHAR(64) NULL,
    status ENUM('active', 'inactive', 'closed') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (branch_id),
    UNIQUE KEY uq_branch_tenant_code (tenant_id, branch_code),
    UNIQUE KEY uq_branch_tenant_id (tenant_id, branch_id),
    KEY idx_branch_tenant_status (tenant_id, status),
    CONSTRAINT fk_branch_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE branch_staff_assignments (
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    membership_id BIGINT UNSIGNED NOT NULL,
    job_title VARCHAR(100) NULL,
    is_primary_branch BOOLEAN NOT NULL DEFAULT FALSE,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at DATETIME NULL,
    PRIMARY KEY (tenant_id, branch_id, membership_id),
    KEY idx_branch_staff_membership (tenant_id, membership_id),
    CONSTRAINT fk_branch_staff_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_branch_staff_membership FOREIGN KEY (tenant_id, membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE customers (
    customer_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NULL,
    default_branch_id BIGINT UNSIGNED NULL,
    customer_number VARCHAR(40) NULL,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(254) NULL,
    phone VARCHAR(32) NULL,
    marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (customer_id),
    UNIQUE KEY uq_customer_tenant_id (tenant_id, customer_id),
    UNIQUE KEY uq_customer_number (tenant_id, customer_number),
    UNIQUE KEY uq_customer_tenant_user (tenant_id, user_id),
    KEY idx_customer_tenant_name (tenant_id, full_name),
    KEY idx_customer_tenant_phone (tenant_id, phone),
    CONSTRAINT fk_customer_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_customer_user FOREIGN KEY (user_id)
        REFERENCES users (user_id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_customer_default_branch FOREIGN KEY (tenant_id, default_branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE menu_categories (
    category_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    parent_category_id BIGINT UNSIGNED NULL,
    parent_category_key BIGINT UNSIGNED
        GENERATED ALWAYS AS (COALESCE(parent_category_id, 0)) STORED,
    category_name VARCHAR(120) NOT NULL,
    description TEXT NULL,
    display_order INT UNSIGNED NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (category_id),
    UNIQUE KEY uq_category_tenant_id (tenant_id, category_id),
    UNIQUE KEY uq_category_name (tenant_id, parent_category_key, category_name),
    KEY idx_category_order (tenant_id, is_active, display_order),
    CONSTRAINT fk_category_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_category_parent FOREIGN KEY (tenant_id, parent_category_id)
        REFERENCES menu_categories (tenant_id, category_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE menu_items (
    menu_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    item_name VARCHAR(160) NOT NULL,
    description TEXT NULL,
    image_url VARCHAR(2048) NULL,
    sku VARCHAR(64) NULL,
    base_price DECIMAL(12,2) NOT NULL,
    tax_rate DECIMAL(7,4) NOT NULL DEFAULT 0.0000,
    preparation_time_minutes SMALLINT UNSIGNED NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_vegetarian BOOLEAN NOT NULL DEFAULT FALSE,
    is_vegan BOOLEAN NOT NULL DEFAULT FALSE,
    is_gluten_free BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (menu_item_id),
    UNIQUE KEY uq_menu_item_tenant_id (tenant_id, menu_item_id),
    UNIQUE KEY uq_menu_item_sku (tenant_id, sku),
    KEY idx_menu_item_category (tenant_id, category_id, is_available, display_order),
    CONSTRAINT chk_menu_item_price CHECK (base_price >= 0),
    CONSTRAINT chk_menu_item_tax CHECK (tax_rate >= 0),
    CONSTRAINT fk_menu_item_category FOREIGN KEY (tenant_id, category_id)
        REFERENCES menu_categories (tenant_id, category_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE menu_item_branches (
    tenant_id BIGINT UNSIGNED NOT NULL,
    menu_item_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    branch_price DECIMAL(12,2) NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (tenant_id, menu_item_id, branch_id),
    KEY idx_menu_branch_availability (tenant_id, branch_id, is_available),
    CONSTRAINT chk_menu_branch_price CHECK (branch_price IS NULL OR branch_price >= 0),
    CONSTRAINT fk_menu_branch_item FOREIGN KEY (tenant_id, menu_item_id)
        REFERENCES menu_items (tenant_id, menu_item_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_menu_branch_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE modifier_groups (
    modifier_group_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    group_name VARCHAR(120) NOT NULL,
    selection_type ENUM('single', 'multiple') NOT NULL DEFAULT 'single',
    min_selections SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    max_selections SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (modifier_group_id),
    UNIQUE KEY uq_modifier_group_tenant_id (tenant_id, modifier_group_id),
    KEY idx_modifier_group_tenant (tenant_id, is_active),
    CONSTRAINT chk_modifier_group_selections CHECK (max_selections >= min_selections),
    CONSTRAINT fk_modifier_group_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE modifier_options (
    modifier_option_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    modifier_group_id BIGINT UNSIGNED NOT NULL,
    option_name VARCHAR(120) NOT NULL,
    price_delta DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (modifier_option_id),
    UNIQUE KEY uq_modifier_option_tenant_id (tenant_id, modifier_option_id),
    KEY idx_modifier_options_group (tenant_id, modifier_group_id, is_available, display_order),
    CONSTRAINT fk_modifier_option_group FOREIGN KEY (tenant_id, modifier_group_id)
        REFERENCES modifier_groups (tenant_id, modifier_group_id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE menu_item_modifier_groups (
    tenant_id BIGINT UNSIGNED NOT NULL,
    menu_item_id BIGINT UNSIGNED NOT NULL,
    modifier_group_id BIGINT UNSIGNED NOT NULL,
    display_order INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (tenant_id, menu_item_id, modifier_group_id),
    CONSTRAINT fk_item_modifier_item FOREIGN KEY (tenant_id, menu_item_id)
        REFERENCES menu_items (tenant_id, menu_item_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_item_modifier_group FOREIGN KEY (tenant_id, modifier_group_id)
        REFERENCES modifier_groups (tenant_id, modifier_group_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE restaurant_tables (
    table_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    table_number VARCHAR(32) NOT NULL,
    capacity SMALLINT UNSIGNED NOT NULL DEFAULT 2,
    location_description VARCHAR(160) NULL,
    status ENUM('available', 'occupied', 'reserved', 'inactive') NOT NULL DEFAULT 'available',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (table_id),
    UNIQUE KEY uq_table_number (tenant_id, branch_id, table_number),
    UNIQUE KEY uq_table_tenant_id (tenant_id, table_id),
    UNIQUE KEY uq_table_tenant_branch_id (tenant_id, branch_id, table_id),
    KEY idx_table_branch_status (tenant_id, branch_id, status),
    CONSTRAINT fk_table_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE qr_codes (
    qr_code_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    table_id BIGINT UNSIGNED NULL,
    token CHAR(64) NOT NULL,
    destination_url VARCHAR(2048) NULL,
    status ENUM('active', 'revoked', 'expired') NOT NULL DEFAULT 'active',
    expires_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (qr_code_id),
    UNIQUE KEY uq_qr_token (token),
    UNIQUE KEY uq_qr_table (tenant_id, table_id),
    KEY idx_qr_branch_status (tenant_id, branch_id, status),
    CONSTRAINT fk_qr_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_qr_table_branch FOREIGN KEY (tenant_id, branch_id, table_id)
        REFERENCES restaurant_tables (tenant_id, branch_id, table_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE orders (
    order_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    customer_id BIGINT UNSIGNED NULL,
    table_id BIGINT UNSIGNED NULL,
    created_by_membership_id BIGINT UNSIGNED NULL,
    order_number VARCHAR(40) NOT NULL,
    order_type ENUM('dine_in', 'takeaway', 'delivery') NOT NULL,
    order_source ENUM('staff', 'qr_code', 'web', 'phone') NOT NULL DEFAULT 'staff',
    status ENUM('pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled', 'refunded') NOT NULL DEFAULT 'pending',
    customer_name_snapshot VARCHAR(160) NULL,
    customer_phone_snapshot VARCHAR(32) NULL,
    delivery_address JSON NULL,
    special_instructions TEXT NULL,
    placed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    confirmed_at DATETIME NULL,
    completed_at DATETIME NULL,
    cancelled_at DATETIME NULL,
    cancellation_reason VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (order_id),
    UNIQUE KEY uq_order_tenant_id (tenant_id, order_id),
    UNIQUE KEY uq_order_tenant_branch_id (tenant_id, branch_id, order_id),
    UNIQUE KEY uq_order_number (tenant_id, branch_id, order_number),
    KEY idx_orders_queue (tenant_id, branch_id, status, placed_at),
    KEY idx_orders_customer (tenant_id, customer_id, placed_at),
    KEY idx_orders_table (tenant_id, branch_id, table_id, status),
    KEY idx_orders_created_by (tenant_id, created_by_membership_id),
    CONSTRAINT fk_order_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_order_customer FOREIGN KEY (tenant_id, customer_id)
        REFERENCES customers (tenant_id, customer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_order_table FOREIGN KEY (tenant_id, branch_id, table_id)
        REFERENCES restaurant_tables (tenant_id, branch_id, table_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_order_created_by FOREIGN KEY (tenant_id, created_by_membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE order_items (
    order_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    order_id BIGINT UNSIGNED NOT NULL,
    menu_item_id BIGINT UNSIGNED NOT NULL,
    item_name_snapshot VARCHAR(160) NOT NULL,
    quantity DECIMAL(10,3) NOT NULL,
    unit_price DECIMAL(12,2) NOT NULL,
    tax_rate_snapshot DECIMAL(7,4) NOT NULL DEFAULT 0.0000,
    discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    kitchen_status ENUM('queued', 'preparing', 'ready', 'served', 'cancelled') NOT NULL DEFAULT 'queued',
    item_notes VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (order_item_id),
    UNIQUE KEY uq_order_item_tenant_id (tenant_id, order_item_id),
    KEY idx_order_items_order (tenant_id, order_id),
    KEY idx_order_items_menu_item (tenant_id, menu_item_id),
    CONSTRAINT chk_order_item_quantity CHECK (quantity > 0),
    CONSTRAINT chk_order_item_price CHECK (unit_price >= 0),
    CONSTRAINT chk_order_item_discount CHECK (discount_amount >= 0),
    CONSTRAINT fk_order_item_order FOREIGN KEY (tenant_id, order_id)
        REFERENCES orders (tenant_id, order_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_order_item_menu FOREIGN KEY (tenant_id, menu_item_id)
        REFERENCES menu_items (tenant_id, menu_item_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE order_item_modifiers (
    order_item_modifier_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    order_item_id BIGINT UNSIGNED NOT NULL,
    modifier_option_id BIGINT UNSIGNED NOT NULL,
    option_name_snapshot VARCHAR(120) NOT NULL,
    price_delta_snapshot DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    quantity DECIMAL(10,3) NOT NULL DEFAULT 1.000,
    PRIMARY KEY (order_item_modifier_id),
    KEY idx_order_modifier_item (tenant_id, order_item_id),
    KEY idx_order_modifier_option (tenant_id, modifier_option_id),
    CONSTRAINT chk_order_modifier_quantity CHECK (quantity > 0),
    CONSTRAINT fk_order_modifier_item FOREIGN KEY (tenant_id, order_item_id)
        REFERENCES order_items (tenant_id, order_item_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_order_modifier_option FOREIGN KEY (tenant_id, modifier_option_id)
        REFERENCES modifier_options (tenant_id, modifier_option_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE bills (
    bill_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    order_id BIGINT UNSIGNED NOT NULL,
    bill_number VARCHAR(40) NOT NULL,
    currency CHAR(3) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    service_charge DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12,2) NOT NULL,
    status ENUM('open', 'issued', 'partially_paid', 'paid', 'void', 'refunded') NOT NULL DEFAULT 'issued',
    issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    due_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (bill_id),
    UNIQUE KEY uq_bill_tenant_id (tenant_id, bill_id),
    UNIQUE KEY uq_bill_order (tenant_id, order_id),
    UNIQUE KEY uq_bill_number (tenant_id, bill_number),
    KEY idx_bill_tenant_status_date (tenant_id, status, issued_at),
    CONSTRAINT chk_bill_amounts CHECK (
        subtotal >= 0 AND discount_amount >= 0 AND tax_amount >= 0
        AND service_charge >= 0 AND total_amount >= 0
    ),
    CONSTRAINT fk_bill_order FOREIGN KEY (tenant_id, order_id)
        REFERENCES orders (tenant_id, order_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE payments (
    payment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    bill_id BIGINT UNSIGNED NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    payment_method ENUM('cash', 'card', 'online', 'wallet', 'bank_transfer', 'other') NOT NULL,
    status ENUM('pending', 'authorized', 'succeeded', 'failed', 'refunded', 'voided') NOT NULL DEFAULT 'pending',
    provider VARCHAR(80) NULL,
    provider_transaction_id VARCHAR(191) NULL,
    idempotency_key VARCHAR(100) NULL,
    processed_by_membership_id BIGINT UNSIGNED NULL,
    paid_at DATETIME NULL,
    failure_reason VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (payment_id),
    UNIQUE KEY uq_payment_tenant_id (tenant_id, payment_id),
    UNIQUE KEY uq_payment_provider_tx (tenant_id, provider, provider_transaction_id),
    UNIQUE KEY uq_payment_idempotency (tenant_id, idempotency_key),
    KEY idx_payment_bill_status (tenant_id, bill_id, status),
    KEY idx_payment_processed_by (tenant_id, processed_by_membership_id),
    CONSTRAINT chk_payment_amount CHECK (amount > 0),
    CONSTRAINT fk_payment_bill FOREIGN KEY (tenant_id, bill_id)
        REFERENCES bills (tenant_id, bill_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_payment_processed_by FOREIGN KEY (tenant_id, processed_by_membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE inventory_items (
    inventory_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    item_name VARCHAR(160) NOT NULL,
    sku VARCHAR(64) NULL,
    unit_of_measure VARCHAR(32) NOT NULL,
    description TEXT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (inventory_item_id),
    UNIQUE KEY uq_inventory_item_tenant_id (tenant_id, inventory_item_id),
    UNIQUE KEY uq_inventory_sku (tenant_id, sku),
    KEY idx_inventory_item_name (tenant_id, item_name),
    CONSTRAINT fk_inventory_item_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE suppliers (
    supplier_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    supplier_name VARCHAR(160) NOT NULL,
    contact_name VARCHAR(160) NULL,
    email VARCHAR(254) NULL,
    phone VARCHAR(32) NULL,
    address JSON NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (supplier_id),
    UNIQUE KEY uq_supplier_tenant_id (tenant_id, supplier_id),
    KEY idx_supplier_tenant_name (tenant_id, supplier_name),
    CONSTRAINT fk_supplier_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE branch_inventory (
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    inventory_item_id BIGINT UNSIGNED NOT NULL,
    quantity_on_hand DECIMAL(14,3) NOT NULL DEFAULT 0.000,
    reorder_level DECIMAL(14,3) NOT NULL DEFAULT 0.000,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, branch_id, inventory_item_id),
    KEY idx_inventory_reorder (tenant_id, branch_id, quantity_on_hand, reorder_level),
    CONSTRAINT chk_branch_inventory_quantities CHECK (
        quantity_on_hand >= 0 AND reorder_level >= 0
    ),
    CONSTRAINT fk_branch_inventory_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_branch_inventory_item FOREIGN KEY (tenant_id, inventory_item_id)
        REFERENCES inventory_items (tenant_id, inventory_item_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE inventory_movements (
    inventory_movement_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    inventory_item_id BIGINT UNSIGNED NOT NULL,
    performed_by_membership_id BIGINT UNSIGNED NULL,
    movement_type ENUM('opening', 'purchase', 'sale', 'waste', 'adjustment', 'return', 'transfer_in', 'transfer_out') NOT NULL,
    quantity_delta DECIMAL(14,3) NOT NULL,
    unit_cost DECIMAL(12,4) NULL,
    reference_type VARCHAR(40) NULL,
    reference_id BIGINT UNSIGNED NULL,
    notes VARCHAR(500) NULL,
    occurred_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (inventory_movement_id),
    KEY idx_inventory_movement_history (tenant_id, branch_id, inventory_item_id, occurred_at),
    KEY idx_inventory_movement_reference (tenant_id, reference_type, reference_id),
    CONSTRAINT chk_inventory_movement_delta CHECK (quantity_delta <> 0),
    CONSTRAINT chk_inventory_movement_cost CHECK (unit_cost IS NULL OR unit_cost >= 0),
    CONSTRAINT fk_inventory_movement_stock FOREIGN KEY (tenant_id, branch_id, inventory_item_id)
        REFERENCES branch_inventory (tenant_id, branch_id, inventory_item_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_inventory_movement_actor FOREIGN KEY (tenant_id, performed_by_membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE menu_item_recipes (
    tenant_id BIGINT UNSIGNED NOT NULL,
    menu_item_id BIGINT UNSIGNED NOT NULL,
    inventory_item_id BIGINT UNSIGNED NOT NULL,
    quantity_required DECIMAL(14,3) NOT NULL,
    PRIMARY KEY (tenant_id, menu_item_id, inventory_item_id),
    CONSTRAINT chk_recipe_quantity CHECK (quantity_required > 0),
    CONSTRAINT fk_recipe_menu_item FOREIGN KEY (tenant_id, menu_item_id)
        REFERENCES menu_items (tenant_id, menu_item_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_recipe_inventory_item FOREIGN KEY (tenant_id, inventory_item_id)
        REFERENCES inventory_items (tenant_id, inventory_item_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE purchase_orders (
    purchase_order_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    supplier_id BIGINT UNSIGNED NOT NULL,
    created_by_membership_id BIGINT UNSIGNED NULL,
    purchase_order_number VARCHAR(40) NOT NULL,
    status ENUM('draft', 'submitted', 'partially_received', 'received', 'cancelled') NOT NULL DEFAULT 'draft',
    ordered_at DATETIME NULL,
    expected_at DATETIME NULL,
    received_at DATETIME NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (purchase_order_id),
    UNIQUE KEY uq_purchase_order_tenant_id (tenant_id, purchase_order_id),
    UNIQUE KEY uq_purchase_order_number (tenant_id, branch_id, purchase_order_number),
    KEY idx_purchase_order_status (tenant_id, branch_id, status, created_at),
    CONSTRAINT fk_purchase_order_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_purchase_order_supplier FOREIGN KEY (tenant_id, supplier_id)
        REFERENCES suppliers (tenant_id, supplier_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_purchase_order_actor FOREIGN KEY (tenant_id, created_by_membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE purchase_order_items (
    purchase_order_item_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    purchase_order_id BIGINT UNSIGNED NOT NULL,
    inventory_item_id BIGINT UNSIGNED NOT NULL,
    quantity_ordered DECIMAL(14,3) NOT NULL,
    quantity_received DECIMAL(14,3) NOT NULL DEFAULT 0.000,
    unit_cost DECIMAL(12,4) NOT NULL,
    PRIMARY KEY (purchase_order_item_id),
    UNIQUE KEY uq_purchase_item_tenant_id (tenant_id, purchase_order_item_id),
    UNIQUE KEY uq_purchase_item_inventory (tenant_id, purchase_order_id, inventory_item_id),
    CONSTRAINT chk_purchase_item_quantities CHECK (
        quantity_ordered > 0 AND quantity_received >= 0 AND quantity_received <= quantity_ordered
    ),
    CONSTRAINT chk_purchase_item_cost CHECK (unit_cost >= 0),
    CONSTRAINT fk_purchase_item_order FOREIGN KEY (tenant_id, purchase_order_id)
        REFERENCES purchase_orders (tenant_id, purchase_order_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_purchase_item_inventory FOREIGN KEY (tenant_id, inventory_item_id)
        REFERENCES inventory_items (tenant_id, inventory_item_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE subscription_plans (
    plan_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    plan_code VARCHAR(60) NOT NULL,
    plan_name VARCHAR(120) NOT NULL,
    description TEXT NULL,
    price DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    billing_interval ENUM('monthly', 'yearly') NOT NULL,
    trial_days SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    max_branches SMALLINT UNSIGNED NULL,
    max_staff INT UNSIGNED NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (plan_id),
    UNIQUE KEY uq_subscription_plan_code (plan_code),
    CONSTRAINT chk_subscription_plan_price CHECK (price >= 0)
) ENGINE=InnoDB;

CREATE TABLE subscription_plan_features (
    plan_id BIGINT UNSIGNED NOT NULL,
    feature_key VARCHAR(80) NOT NULL,
    feature_value VARCHAR(255) NULL,
    PRIMARY KEY (plan_id, feature_key),
    CONSTRAINT fk_plan_feature_plan FOREIGN KEY (plan_id)
        REFERENCES subscription_plans (plan_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE tenant_subscriptions (
    subscription_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    plan_id BIGINT UNSIGNED NOT NULL,
    status ENUM('trialing', 'active', 'past_due', 'cancelled', 'expired') NOT NULL DEFAULT 'trialing',
    started_at DATETIME NOT NULL,
    current_period_start DATETIME NOT NULL,
    current_period_end DATETIME NOT NULL,
    trial_ends_at DATETIME NULL,
    cancelled_at DATETIME NULL,
    external_subscription_id VARCHAR(191) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (subscription_id),
    UNIQUE KEY uq_subscription_tenant_id (tenant_id, subscription_id),
    UNIQUE KEY uq_subscription_external_id (external_subscription_id),
    KEY idx_subscription_tenant_status (tenant_id, status, current_period_end),
    CONSTRAINT chk_subscription_period CHECK (current_period_end > current_period_start),
    CONSTRAINT fk_subscription_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_subscription_plan FOREIGN KEY (plan_id)
        REFERENCES subscription_plans (plan_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE subscription_payments (
    subscription_payment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    subscription_id BIGINT UNSIGNED NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    status ENUM('pending', 'succeeded', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
    provider VARCHAR(80) NULL,
    provider_transaction_id VARCHAR(191) NULL,
    billing_period_start DATETIME NULL,
    billing_period_end DATETIME NULL,
    paid_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (subscription_payment_id),
    UNIQUE KEY uq_subscription_payment_provider_tx (provider, provider_transaction_id),
    KEY idx_subscription_payments_history (tenant_id, subscription_id, created_at),
    CONSTRAINT chk_subscription_payment_amount CHECK (amount >= 0),
    CONSTRAINT fk_subscription_payment_subscription FOREIGN KEY (tenant_id, subscription_id)
        REFERENCES tenant_subscriptions (tenant_id, subscription_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE feedback (
    feedback_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    branch_id BIGINT UNSIGNED NOT NULL,
    customer_id BIGINT UNSIGNED NULL,
    order_id BIGINT UNSIGNED NULL,
    rating TINYINT UNSIGNED NOT NULL,
    subject VARCHAR(160) NULL,
    comment TEXT NULL,
    status ENUM('new', 'reviewed', 'resolved', 'hidden') NOT NULL DEFAULT 'new',
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME NULL,
    PRIMARY KEY (feedback_id),
    UNIQUE KEY uq_feedback_tenant_id (tenant_id, feedback_id),
    KEY idx_feedback_branch_status_date (tenant_id, branch_id, status, submitted_at),
    KEY idx_feedback_customer (tenant_id, customer_id, submitted_at),
    CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT fk_feedback_branch FOREIGN KEY (tenant_id, branch_id)
        REFERENCES branches (tenant_id, branch_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_feedback_customer FOREIGN KEY (tenant_id, customer_id)
        REFERENCES customers (tenant_id, customer_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_feedback_order FOREIGN KEY (tenant_id, branch_id, order_id)
        REFERENCES orders (tenant_id, branch_id, order_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notifications (
    notification_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    created_by_membership_id BIGINT UNSIGNED NULL,
    notification_type VARCHAR(60) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    payload JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (notification_id),
    UNIQUE KEY uq_notification_tenant_id (tenant_id, notification_id),
    KEY idx_notification_tenant_created (tenant_id, created_at),
    CONSTRAINT fk_notification_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_notification_creator FOREIGN KEY (tenant_id, created_by_membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notification_recipients (
    recipient_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NOT NULL,
    notification_id BIGINT UNSIGNED NOT NULL,
    membership_id BIGINT UNSIGNED NULL,
    customer_id BIGINT UNSIGNED NULL,
    delivery_channel ENUM('in_app', 'email', 'sms', 'push') NOT NULL DEFAULT 'in_app',
    delivery_status ENUM('queued', 'sent', 'failed', 'read') NOT NULL DEFAULT 'queued',
    read_at DATETIME NULL,
    sent_at DATETIME NULL,
    PRIMARY KEY (recipient_id),
    UNIQUE KEY uq_notification_membership_delivery (tenant_id, notification_id, delivery_channel, membership_id),
    UNIQUE KEY uq_notification_customer_delivery (tenant_id, notification_id, delivery_channel, customer_id),
    KEY idx_notification_recipient_membership (tenant_id, membership_id, delivery_status),
    KEY idx_notification_recipient_customer (tenant_id, customer_id, delivery_status),
    CONSTRAINT chk_notification_recipient CHECK (
        (membership_id IS NOT NULL AND customer_id IS NULL)
        OR (membership_id IS NULL AND customer_id IS NOT NULL)
    ),
    CONSTRAINT fk_notification_recipient_notification FOREIGN KEY (tenant_id, notification_id)
        REFERENCES notifications (tenant_id, notification_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_notification_recipient_membership FOREIGN KEY (tenant_id, membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_notification_recipient_customer FOREIGN KEY (tenant_id, customer_id)
        REFERENCES customers (tenant_id, customer_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
    audit_log_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT UNSIGNED NULL,
    actor_user_id BIGINT UNSIGNED NULL,
    actor_membership_id BIGINT UNSIGNED NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100) NULL,
    before_data JSON NULL,
    after_data JSON NULL,
    ip_address VARBINARY(16) NULL,
    user_agent VARCHAR(512) NULL,
    occurred_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (audit_log_id),
    KEY idx_audit_tenant_time (tenant_id, occurred_at),
    KEY idx_audit_entity (tenant_id, entity_type, entity_id, occurred_at),
    KEY idx_audit_actor (actor_user_id, occurred_at),
    CONSTRAINT fk_audit_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (tenant_id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_audit_actor_user FOREIGN KEY (actor_user_id)
        REFERENCES users (user_id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_audit_actor_membership FOREIGN KEY (tenant_id, actor_membership_id)
        REFERENCES tenant_memberships (tenant_id, membership_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_audit_membership_tenant CHECK (
        actor_membership_id IS NULL OR tenant_id IS NOT NULL
    )
) ENGINE=InnoDB;
