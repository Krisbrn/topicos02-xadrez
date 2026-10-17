package br.unitins.tp1.xadrez.e.comerce.exception.mapper;

import br.unitins.tp1.xadrez.e.comerce.exception.ProblemDetails;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.UriInfo;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

@Provider
public class BadRequestExceptionMapper implements ExceptionMapper<BadRequestException> {

    private static final String TYPE = "https://example.com/problems/bad-request";
    private static final String TITLE = "Bad Request";

    @Context
    UriInfo uriInfo;

    @Override
    public Response toResponse(BadRequestException exception) {
        String instancePath = uriInfo.getRequestUri().getPath();
        if (!instancePath.startsWith("/")) {
            instancePath = "/" + instancePath;
        }

        ProblemDetails problem = new ProblemDetails(
                TYPE,
                TITLE,
                Response.Status.BAD_REQUEST.getStatusCode(),
                exception.getMessage(),
                instancePath);

        return Response.status(Response.Status.BAD_REQUEST)
                .type(MediaType.valueOf("application/problem+json"))
                .entity(problem)
                .build();
    }
}
