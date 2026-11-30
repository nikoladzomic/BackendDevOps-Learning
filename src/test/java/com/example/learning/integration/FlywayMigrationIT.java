package com.example.learning.integration;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * Proverava da Flyway V1 prolazi na pravom MySQL 8.0 i da se Hibernate
 * (ddl-auto=validate) slaze sa semom. Ako se entitet i migracija razilaze,
 * kontekst se ne podize i test pada.
 */
@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver"
})
@ActiveProfiles("test")
@Testcontainers
class FlywayMigrationIT {

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.0");

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void v1MigrationIsAppliedSuccessfully() {
        Integer applied = jdbc.queryForObject(
                "SELECT COUNT(*) FROM flyway_schema_history WHERE version = '1' AND success = 1",
                Integer.class);
        assertEquals(1, applied);
    }

    @Test
    void coreTablesExist() {
        Integer tables = jdbc.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables "
                        + "WHERE table_schema = DATABASE() AND table_name IN ('categories','products','carts')",
                Integer.class);
        assertEquals(3, tables);
    }

    @Test
    @Transactional
    void categoryNameIsUnique() {
        jdbc.update("INSERT INTO categories (name, active) VALUES ('dup', b'1')");
        assertThrows(DataIntegrityViolationException.class,
                () -> jdbc.update("INSERT INTO categories (name, active) VALUES ('dup', b'1')"));
    }
}