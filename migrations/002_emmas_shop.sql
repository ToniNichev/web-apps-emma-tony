-- Emma's Shop: a family-only catalog of Emma's handmade items.
--
-- No payments happen on the site. A family member taps "I want this!",
-- which creates a shop_request and notifies Emma; payment and hand-off are
-- arranged in person by a parent. Run by hand against the DB (same as 001).

CREATE TABLE shop_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  seller_id INT NOT NULL,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  price_cents INT UNSIGNED NOT NULL DEFAULT 0,
  image_url VARCHAR(255) DEFAULT NULL,
  thumbnail_url VARCHAR(255) DEFAULT NULL,
  sold_out TINYINT(1) NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,       -- 0 = removed (soft delete keeps old requests intact)
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  KEY seller_id (seller_id),
  CONSTRAINT shop_items_seller FOREIGN KEY (seller_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE shop_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id INT NOT NULL,
  buyer_id INT NOT NULL,
  quantity TINYINT UNSIGNED NOT NULL DEFAULT 1,
  note VARCHAR(200) NOT NULL DEFAULT '',
  status ENUM('pending', 'done', 'declined', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY item_id (item_id),
  KEY buyer_id (buyer_id),
  KEY status (status),
  CONSTRAINT shop_requests_item FOREIGN KEY (item_id) REFERENCES shop_items (id) ON DELETE CASCADE,
  CONSTRAINT shop_requests_buyer FOREIGN KEY (buyer_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE notifications MODIFY type ENUM(
  'like','comment','follow','message','poll_vote','challenge_response','kindness_note',
  'game_invite','hangout_invite','rps_invite','trivia_invite',
  'shop_request','shop_update'
) NOT NULL;
