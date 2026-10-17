package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.ListaDesejosResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.ListaDesejosMapper;
import br.unitins.tp1.xadrez.e.comerce.service.ListaDesejosService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/admin/lista-desejos")
@Tag(name = "Admin - Lista Desejos")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class ListaDesejosAdminResource {

    @Inject
    ListaDesejosService listaDesejosService;

    @GET
    public Response findAll() {
        List<ListaDesejosResponseDTO> response = listaDesejosService.findAll().stream()
                .map(ListaDesejosMapper::toResponseDTO)
                .toList();

        return Response.ok(response).build();
    }
}