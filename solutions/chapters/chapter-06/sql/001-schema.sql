CREATE TABLE authors (
 id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 display_name VARCHAR(120) NOT NULL
) ENGINE=InnoDB;
CREATE TABLE articles (
 id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(160) NOT NULL,
 body TEXT NOT NULL,
 status VARCHAR(20) NOT NULL DEFAULT 'draft',
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP NULL DEFAULT NULL,
 author_id INT NULL,
 CONSTRAINT fk_articles_author FOREIGN KEY (author_id) REFERENCES authors(id),
 CONSTRAINT valid_status CHECK (status IN ('draft','published'))
) ENGINE=InnoDB;
-- Transaction preview: deliberately tiny audit relationship, not a complete logging service.
CREATE TABLE article_events (
 id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 article_id INT NOT NULL,
 event VARCHAR(40) NOT NULL,
 FOREIGN KEY (article_id) REFERENCES articles(id)
) ENGINE=InnoDB;
-- Try It Yourself: resource with PK plus three meaningful columns and FK.
CREATE TABLE books (
 id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(160) NOT NULL,
 isbn VARCHAR(30) NOT NULL,
 published_year INT NOT NULL,
 author_id INT NULL,
 FOREIGN KEY (author_id) REFERENCES authors(id)
) ENGINE=InnoDB;
