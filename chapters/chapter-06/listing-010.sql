CREATE TABLE authors (
  id INT NOT NULL AUTO_INCREMENT,
  display_name VARCHAR(120) NOT NULL,
  PRIMARY KEY (id)
);

ALTER TABLE articles
  ADD COLUMN author_id INT NULL,
  ADD CONSTRAINT fk_articles_author
    FOREIGN KEY (author_id) REFERENCES authors(id);
