package br.unitins.tp1.xadrez.e.comerce.exception;

public enum ProblemType {
    VALIDATION_ERROR("validation-error", "Validation Error", "VALIDATION_ERROR"),
    BAD_REQUEST("bad-request", "Bad Request", "BAD_REQUEST"),
    UNAUTHORIZED("unauthorized", "Unauthorized", "UNAUTHORIZED"),
    FORBIDDEN("forbidden", "Forbidden", "FORBIDDEN"),
    NOT_FOUND("not-found", "Not Found", "RESOURCE_NOT_FOUND"),
    CONFLICT("conflict", "Conflict", "RESOURCE_CONFLICT"),
    PRECONDITION_FAILED("precondition-failed", "Precondition Failed", "PRECONDITION_FAILED"),
    DB_UNIQUE_VIOLATION("unique-violation", "Conflito de Registro Único", "DB_UNIQUE_VIOLATION"),
    DB_FOREIGN_KEY_VIOLATION("foreign-key-violation", "Violação de Integridade Referencial", "DB_FOREIGN_KEY_VIOLATION"),
    DB_DATA_INTEGRITY("data-integrity", "Dados Inválidos para Persistência", "DB_DATA_INTEGRITY"),
    DB_OPTIMISTIC_LOCK("optimistic-lock", "Conflito de Concorrência", "DB_CONCURRENCY_CONFLICT"),
    DB_UNAVAILABLE("database-unavailable", "Serviço Temporariamente Indisponível", "DB_UNAVAILABLE"),
    DB_TIMEOUT("database-timeout", "Tempo Limite Excedido", "DB_TIMEOUT"),
    SERVICE_UNAVAILABLE("service-unavailable", "Serviço Indisponível", "SERVICE_UNAVAILABLE"),
    INTERNAL_ERROR("internal-error", "Erro Interno do Servidor", "INTERNAL_SERVER_ERROR");

    private static final String BASE_URI = "https://gambito-store.unitins.br/problems/";

    private final String slug;
    private final String title;
    private final String code;

    ProblemType(String slug, String title, String code) {
        this.slug = slug;
        this.title = title;
        this.code = code;
    }

    public String getUri() {
        return BASE_URI + slug;
    }

    public String getTitle() {
        return title;
    }

    public String getCode() {
        return code;
    }
}
