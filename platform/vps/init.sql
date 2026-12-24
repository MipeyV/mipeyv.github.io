\set password `cat /run/secrets/role`
CREATE ROLE portfolio LOGIN PASSWORD :'password';
REVOKE ALL ON DATABASE portfolio FROM PUBLIC;
GRANT CONNECT ON DATABASE portfolio TO portfolio;
GRANT CREATE, USAGE ON SCHEMA public TO portfolio;
