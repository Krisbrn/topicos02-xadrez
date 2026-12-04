package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.DashboardAdminResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.service.DashboardService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/admin/dashboard")
@Tag(name = "Admin - Dashboard")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class DashboardResource {

    @Inject
    DashboardService dashboardService;

    @GET
    public Response obterResumo(@QueryParam("dias") @DefaultValue("30") int dias) {
        DashboardAdminResponseDTO resumo = dashboardService.obterResumo(dias);
        return Response.ok(resumo).build();
    }
}
