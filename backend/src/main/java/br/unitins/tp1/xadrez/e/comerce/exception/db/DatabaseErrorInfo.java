package br.unitins.tp1.xadrez.e.comerce.exception.db;

public record DatabaseErrorInfo(
        DatabaseErrorCategory category,
        String sqlState,
        String constraintName,
        String propertyName
) {
}
