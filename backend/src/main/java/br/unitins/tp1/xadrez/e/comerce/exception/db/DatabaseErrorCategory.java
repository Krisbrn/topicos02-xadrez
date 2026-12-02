package br.unitins.tp1.xadrez.e.comerce.exception.db;

public enum DatabaseErrorCategory {
    UNIQUE_VIOLATION,
    FOREIGN_KEY_VIOLATION,
    NOT_NULL_VIOLATION,
    CHECK_VIOLATION,
    DATA_EXCEPTION,
    DATA_INTEGRITY_GENERIC,
    OPTIMISTIC_LOCK,
    LOCK_CONFLICT,
    ENTITY_NOT_FOUND,
    UNAVAILABLE,
    TIMEOUT
}
