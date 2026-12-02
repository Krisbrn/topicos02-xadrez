package br.unitins.tp1.xadrez.e.comerce.exception.db;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.SQLException;
import java.sql.SQLTransientConnectionException;
import java.util.Optional;

import org.hibernate.PropertyValueException;
import org.hibernate.StaleObjectStateException;
import org.hibernate.exception.ConstraintViolationException;
import org.hibernate.exception.DataException;
import org.hibernate.exception.JDBCConnectionException;
import org.hibernate.exception.LockAcquisitionException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import io.quarkus.arc.ArcUndeclaredThrowableException;
import io.quarkus.narayana.jta.QuarkusTransactionException;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.LockTimeoutException;
import jakarta.persistence.OptimisticLockException;
import jakarta.persistence.PersistenceException;
import jakarta.persistence.PessimisticLockException;
import jakarta.persistence.QueryTimeoutException;
import jakarta.transaction.RollbackException;

class DatabaseExceptionClassifierTest {

    private DatabaseExceptionClassifier classifier;

    @BeforeEach
    void setUp() {
        classifier = new DatabaseExceptionClassifier();
    }

    @Test
    void shouldReturnEmptyForNullOrNonDatabaseException() {
        assertTrue(classifier.classify(null).isEmpty());
        assertTrue(classifier.classify(new IllegalStateException("erro de dominio")).isEmpty());
    }

    @Test
    void shouldUnwrapDeepQuarkusTransactionAndArcWrapperForUniqueViolation() {
        SQLException sqlEx = new SQLException("duplicate key value violates unique constraint", "23505");
        ConstraintViolationException cve = new ConstraintViolationException(
                "could not execute statement", sqlEx, "\"public\".\"uk_usuario_cpf\"");
        PersistenceException persistenceEx = new PersistenceException(cve);
        RollbackException rollbackEx = new RollbackException("Transaction marked for rollback");
        rollbackEx.initCause(persistenceEx);
        ArcUndeclaredThrowableException arcEx = new ArcUndeclaredThrowableException(rollbackEx);

        Optional<DatabaseErrorInfo> result = classifier.classify(arcEx);

        assertTrue(result.isPresent());
        assertEquals(DatabaseErrorCategory.UNIQUE_VIOLATION, result.get().category());
        assertEquals("23505", result.get().sqlState());
        assertEquals("uk_usuario_cpf", result.get().constraintName());
    }

    @Test
    void shouldNormalizeH2ConstraintNameFormat() {
        SQLException sqlEx = new SQLException("Unique index or primary key violation", "23505");
        ConstraintViolationException cve = new ConstraintViolationException(
                "could not execute statement",
                sqlEx,
                "PUBLIC.UK_CUPOM_CODIGO_INDEX_4 ON PUBLIC.CUPOM_DESCONTO(CODIGO NULLS FIRST) VALUES ('PROMO10')");
        QuarkusTransactionException txEx = new QuarkusTransactionException(cve);

        Optional<DatabaseErrorInfo> result = classifier.classify(txEx);

        assertTrue(result.isPresent());
        assertEquals(DatabaseErrorCategory.UNIQUE_VIOLATION, result.get().category());
        assertEquals("uk_cupom_codigo_index_4", result.get().constraintName());
    }

    @ParameterizedTest
    @CsvSource({
            "23505, UNIQUE_VIOLATION",
            "23503, FOREIGN_KEY_VIOLATION",
            "23506, FOREIGN_KEY_VIOLATION",
            "23502, NOT_NULL_VIOLATION",
            "23514, CHECK_VIOLATION",
            "23513, CHECK_VIOLATION",
            "22001, DATA_EXCEPTION",
            "22003, DATA_EXCEPTION",
            "22P02, DATA_EXCEPTION",
            "40P01, LOCK_CONFLICT",
            "40001, LOCK_CONFLICT",
            "55P03, LOCK_CONFLICT",
            "57014, TIMEOUT",
            "53300, UNAVAILABLE",
            "57P01, UNAVAILABLE",
            "57P03, UNAVAILABLE",
            "08001, UNAVAILABLE",
            "08006, UNAVAILABLE",
            "23999, DATA_INTEGRITY_GENERIC",
            "22999, DATA_EXCEPTION"
    })
    void shouldClassifySqlStatesCorrectly(String sqlState, DatabaseErrorCategory expectedCategory) {
        SQLException sqlEx = new SQLException("Erro SQL simulado", sqlState);
        PersistenceException wrapper = new PersistenceException(sqlEx);

        Optional<DatabaseErrorInfo> result = classifier.classify(wrapper);

        assertTrue(result.isPresent());
        assertEquals(expectedCategory, result.get().category());
        assertEquals(sqlState, result.get().sqlState());
    }

    @Test
    void shouldClassifyJpaAndHibernateSpecificExceptions() {
        assertEquals(DatabaseErrorCategory.OPTIMISTIC_LOCK,
                classifier.classify(new OptimisticLockException("stale")).orElseThrow().category());
        assertEquals(DatabaseErrorCategory.OPTIMISTIC_LOCK,
                classifier.classify(new StaleObjectStateException("JogoXadrez", 1L)).orElseThrow().category());
        assertEquals(DatabaseErrorCategory.ENTITY_NOT_FOUND,
                classifier.classify(new EntityNotFoundException("not found")).orElseThrow().category());
        assertEquals(DatabaseErrorCategory.TIMEOUT,
                classifier.classify(new QueryTimeoutException("timeout")).orElseThrow().category());
        assertEquals(DatabaseErrorCategory.LOCK_CONFLICT,
                classifier.classify(new LockTimeoutException("lock timeout")).orElseThrow().category());
        assertEquals(DatabaseErrorCategory.LOCK_CONFLICT,
                classifier.classify(new PessimisticLockException("pessimistic")).orElseThrow().category());
        assertEquals(DatabaseErrorCategory.LOCK_CONFLICT,
                classifier.classify(new LockAcquisitionException("deadlock", new SQLException("deadlock", "40P01")))
                        .orElseThrow().category());
        assertEquals(DatabaseErrorCategory.UNAVAILABLE,
                classifier.classify(new JDBCConnectionException("conn lost", new SQLException("lost", "08006")))
                        .orElseThrow().category());
        assertEquals(DatabaseErrorCategory.UNAVAILABLE,
                classifier.classify(new SQLTransientConnectionException("pool exhausted")).orElseThrow().category());
        assertEquals(DatabaseErrorCategory.DATA_EXCEPTION,
                classifier.classify(new DataException("too long", new SQLException("trunc", "22001")))
                        .orElseThrow().category());
    }

    @Test
    void shouldExtractPropertyNameFromPropertyValueException() {
        PropertyValueException pve = new PropertyValueException("not-null property references a null value", "CupomDesconto", "tipo");

        DatabaseErrorInfo info = classifier.classify(pve).orElseThrow();

        assertEquals(DatabaseErrorCategory.NOT_NULL_VIOLATION, info.category());
        assertEquals("tipo", info.propertyName());
    }

    @Test
    void shouldPreventInfiniteLoopOnCyclicCauseChain() {
        RuntimeException a = new RuntimeException("A");
        RuntimeException b = new RuntimeException("B", a);
        a.initCause(b);

        assertTrue(classifier.classify(a).isEmpty());
    }
}
