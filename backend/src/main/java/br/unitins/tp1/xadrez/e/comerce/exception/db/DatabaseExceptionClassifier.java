package br.unitins.tp1.xadrez.e.comerce.exception.db;

import java.sql.SQLException;
import java.sql.SQLTransientConnectionException;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

import org.hibernate.JDBCException;
import org.hibernate.PropertyValueException;
import org.hibernate.StaleObjectStateException;
import org.hibernate.exception.ConstraintViolationException;
import org.hibernate.exception.DataException;
import org.hibernate.exception.JDBCConnectionException;
import org.hibernate.exception.LockAcquisitionException;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.LockTimeoutException;
import jakarta.persistence.OptimisticLockException;
import jakarta.persistence.PessimisticLockException;
import jakarta.persistence.QueryTimeoutException;

@ApplicationScoped
public class DatabaseExceptionClassifier {

    public Optional<DatabaseErrorInfo> classify(Throwable throwable) {
        if (throwable == null) {
            return Optional.empty();
        }

        Set<Throwable> visited = Collections.newSetFromMap(new IdentityHashMap<>());
        Throwable current = throwable;

        String constraintName = null;
        String sqlState = null;

        while (current != null && visited.add(current)) {
            if (current instanceof OptimisticLockException || current instanceof StaleObjectStateException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.OPTIMISTIC_LOCK, null, null, null));
            }
            if (current instanceof EntityNotFoundException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.ENTITY_NOT_FOUND, null, null, null));
            }
            if (current instanceof QueryTimeoutException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.TIMEOUT, null, null, null));
            }
            if (current instanceof LockTimeoutException
                    || current instanceof PessimisticLockException
                    || current instanceof LockAcquisitionException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.LOCK_CONFLICT, null, null, null));
            }
            if (current instanceof JDBCConnectionException || current instanceof SQLTransientConnectionException) {
                return Optional.of(new DatabaseErrorInfo(DatabaseErrorCategory.UNAVAILABLE, null, null, null));
            }
            if (current instanceof PropertyValueException pve) {
                return Optional.of(new DatabaseErrorInfo(
                        DatabaseErrorCategory.NOT_NULL_VIOLATION, null, null, pve.getPropertyName()));
            }
            if (current instanceof ConstraintViolationException cve) {
                constraintName = normalizeConstraintName(cve.getConstraintName());
                sqlState = cve.getSQLState();
                return Optional.of(classifyConstraint(sqlState, constraintName));
            }
            if (current instanceof DataException de) {
                return Optional.of(new DatabaseErrorInfo(
                        DatabaseErrorCategory.DATA_EXCEPTION, de.getSQLState(), null, null));
            }
            if (current instanceof JDBCException je && sqlState == null) {
                sqlState = je.getSQLState();
            }
            if (current instanceof SQLException sqlEx) {
                DatabaseErrorInfo byState = classifyBySqlState(sqlEx.getSQLState(), constraintName);
                if (byState != null) {
                    return Optional.of(byState);
                }
            }
            current = current.getCause();
        }

        if (sqlState != null) {
            return Optional.ofNullable(classifyBySqlState(sqlState, constraintName));
        }

        return Optional.empty();
    }

    private DatabaseErrorInfo classifyConstraint(String sqlState, String constraintName) {
        if ("23505".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.UNIQUE_VIOLATION, sqlState, constraintName, null);
        }
        if ("23503".equals(sqlState) || "23506".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.FOREIGN_KEY_VIOLATION, sqlState, constraintName, null);
        }
        if ("23502".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.NOT_NULL_VIOLATION, sqlState, constraintName, null);
        }
        if ("23514".equals(sqlState) || "23513".equals(sqlState)) {
            return new DatabaseErrorInfo(DatabaseErrorCategory.CHECK_VIOLATION, sqlState, constraintName, null);
        }
        return new DatabaseErrorInfo(DatabaseErrorCategory.DATA_INTEGRITY_GENERIC, sqlState, constraintName, null);
    }

    private DatabaseErrorInfo classifyBySqlState(String sqlState, String constraintName) {
        if (sqlState == null || sqlState.length() < 2) {
            return null;
        }
        return switch (sqlState) {
            case "23505" -> new DatabaseErrorInfo(DatabaseErrorCategory.UNIQUE_VIOLATION, sqlState, constraintName, null);
            case "23503", "23506" -> new DatabaseErrorInfo(DatabaseErrorCategory.FOREIGN_KEY_VIOLATION, sqlState, constraintName, null);
            case "23502" -> new DatabaseErrorInfo(DatabaseErrorCategory.NOT_NULL_VIOLATION, sqlState, constraintName, null);
            case "23514", "23513" -> new DatabaseErrorInfo(DatabaseErrorCategory.CHECK_VIOLATION, sqlState, constraintName, null);
            case "22001", "22003", "22P02" -> new DatabaseErrorInfo(DatabaseErrorCategory.DATA_EXCEPTION, sqlState, null, null);
            case "40P01", "40001", "55P03" -> new DatabaseErrorInfo(DatabaseErrorCategory.LOCK_CONFLICT, sqlState, null, null);
            case "57014" -> new DatabaseErrorInfo(DatabaseErrorCategory.TIMEOUT, sqlState, null, null);
            case "53300", "57P01", "57P02", "57P03" -> new DatabaseErrorInfo(DatabaseErrorCategory.UNAVAILABLE, sqlState, null, null);
            default -> {
                if (sqlState.startsWith("08")) {
                    yield new DatabaseErrorInfo(DatabaseErrorCategory.UNAVAILABLE, sqlState, null, null);
                }
                if (sqlState.startsWith("23")) {
                    yield new DatabaseErrorInfo(DatabaseErrorCategory.DATA_INTEGRITY_GENERIC, sqlState, constraintName, null);
                }
                if (sqlState.startsWith("22")) {
                    yield new DatabaseErrorInfo(DatabaseErrorCategory.DATA_EXCEPTION, sqlState, null, null);
                }
                yield null;
            }
        };
    }

    private String normalizeConstraintName(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String clean = raw.replace("\"", "").trim().toLowerCase(Locale.ROOT);
        int onIdx = clean.indexOf(" on ");
        if (onIdx > 0) {
            clean = clean.substring(0, onIdx).trim();
        }
        int spaceIdx = clean.indexOf(' ');
        if (spaceIdx > 0) {
            clean = clean.substring(0, spaceIdx).trim();
        }
        int dotIdx = clean.lastIndexOf('.');
        return dotIdx >= 0 ? clean.substring(dotIdx + 1) : clean;
    }
}
