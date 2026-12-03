CREATE TABLE IF NOT EXISTS `category_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `item_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `quantity_on_hand` INT NOT NULL,
  `quantity_on_hold` INT NOT NULL,
  `quantity_sellable` INT NOT NULL,
  `description` text,
  `category_id` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(category_id) REFERENCES category_tbl(id)
);

CREATE TABLE IF NOT EXISTS `item_image_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `item_id` INT NOT NULL,
  `is_thumbnail` TINYINT NOT NULL DEFAULT(0),
  `filename` VARCHAR(255) NOT NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(50) NOT NULL,
  `image_size` INT,
  `path` VARCHAR(255),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(item_id) REFERENCES item_tbl(id)
);

CREATE TABLE IF NOT EXISTS `sales_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `transaction_code` VARCHAR(25) NOT NULL,
  `order_date` DATE NOT NULL,
  `payment_date` DATE,
  `delivery_date` DATE,
  `customer_id` INT,
  `customer_name` VARCHAR(50) NOT NULL,
  `address` TEXT,
  `status` VARCHAR(50),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(customer_id) REFERENCES customer_tbl(id)
);

CREATE TABLE IF NOT EXISTS `sales_item_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `sales_id` INT NOT NULL,
  `item_id` INT NOT NULL,
  `price` DECIMAL(22, 6) NOT NULL,
  `quantity` INT NOT NULL,
  `discount` DECIMAL(22, 6) NOT NULL,
  `total_price` DECIMAL(22, 6) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(sales_id) REFERENCES sales_tbl(id),
  FOREIGN KEY(item_id) REFERENCES item_tbl(id)
);

CREATE TABLE IF NOT EXISTS `sales_payment_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `sales_id` INT NOT NULL,
  `reference_no` VARCHAR(250) NOT NULL,
  `payment_date` DATE,
  `payment_channel` VARCHAR(50),
  `account_number` VARCHAR(25),
  `account_holder_name` VARCHAR(150),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(sales_id) REFERENCES sales_tbl(id)
);

CREATE TABLE IF NOT EXISTS `user_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `display_name` VARCHAR(250) NOT NULL,
  `username` VARCHAR(50) NOT NULL,
  `password` TEXT NOT NULL,
  `email` varchar(250) NOT NULL,
  `isactive` TINYINT NOT NULL,
  `last_login` TIMESTAMP,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `audit_trail_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `model` VARCHAR(50) not null,
  `service_name` VARCHAR(150) not null,
  `package_name` VARCHAR(250) not null,
  `record_id` INT,
  `action` VARCHAR(50),
  `old_record` TEXT,
  `new_record` TEXT,
  `user_id` INT,
  `username` VARCHAR(250),
  `source_url` VARCHAR(255),
  `source_menu_url` VARCHAR(255),
  `source_id` INT,
  `source_package_name` VARCHAR(250),
  `source_service_name` VARCHAR(150),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `payment_channel_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `channel_name` VARCHAR(50) NOT NULL,
  `account_number` VARCHAR(25) NOT NULL,
  `account_holder_name` VARCHAR(150) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `city_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`)
);

CREATE TABLE IF NOT EXISTS `district_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `city_id` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(city_id) REFERENCES city_tbl(id)
);

CREATE TABLE IF NOT EXISTS `sub_district_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `city_id` INT NOT NULL,
  `district_id` INT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `post_code` VARCHAR(5),
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(district_id) REFERENCES district_tbl(id),
  FOREIGN KEY(city_id) REFERENCES city_tbl(id)
);

CREATE TABLE IF NOT EXISTS `customer_tbl` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(100) NOT NULL,
  `middle_name` VARCHAR(100),
  `last_name` VARCHAR(100),
  `phone_number` VARCHAR(25),
  `email` VARCHAR(255),
  `full_text_address` TEXT,
  `city_id` INT,
  `district_id` INT,
  `sub_district_id` INT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP,
  `rowversion` INT,
  PRIMARY KEY (`id`),
  FOREIGN KEY(city_id) REFERENCES city_tbl(id),
  FOREIGN KEY(district_id) REFERENCES district_tbl(id),
  FOREIGN KEY(sub_district_id) REFERENCES sub_district_tbl(id)
);