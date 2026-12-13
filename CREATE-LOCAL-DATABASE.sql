-- Run in pgAdmin Query Tool as a PostgreSQL administrator.
-- Replace the placeholder password with a unique, strong password.
-- URL-encode special characters in that password when placing it in DATABASE_URL.
CREATE ROLE distribution_app LOGIN PASSWORD 'REPLACE_WITH_A_UNIQUE_STRONG_PASSWORD';
CREATE DATABASE distribution_desk OWNER distribution_app;
REVOKE ALL ON DATABASE distribution_desk FROM PUBLIC;
GRANT CONNECT, TEMPORARY ON DATABASE distribution_desk TO distribution_app;
