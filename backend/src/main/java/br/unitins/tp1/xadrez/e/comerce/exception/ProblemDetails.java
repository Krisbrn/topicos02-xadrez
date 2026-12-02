package br.unitins.tp1.xadrez.e.comerce.exception;

import java.time.OffsetDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ProblemDetails(
        String type,
        String title,
        int status,
        String detail,
        String instance,
        OffsetDateTime timestamp,
        String code,
        String errorId,
        List<FieldError> errors
) {
    public static final String MEDIA_TYPE = "application/problem+json";

    public static ProblemDetails of(
            ProblemType problemType,
            int status,
            String detail,
            String instance,
            String errorId,
            List<FieldError> errors) {
        return new ProblemDetails(
                problemType.getUri(),
                problemType.getTitle(),
                status,
                detail,
                normalizeInstance(instance),
                OffsetDateTime.now(),
                problemType.getCode(),
                errorId,
                (errors == null || errors.isEmpty()) ? null : List.copyOf(errors));
    }

    private static String normalizeInstance(String path) {
        if (path == null || path.isBlank()) {
            return "/";
        }
        return path.startsWith("/") ? path : "/" + path;
    }
}
