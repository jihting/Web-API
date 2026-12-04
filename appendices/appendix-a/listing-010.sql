CREATE DATABASE articlehub;
CREATE USER 'articlehub_user'@'localhost' IDENTIFIED BY 'articlehub_pass';
GRANT ALL PRIVILEGES ON articlehub.* TO 'articlehub_user'@'localhost';
FLUSH PRIVILEGES;
