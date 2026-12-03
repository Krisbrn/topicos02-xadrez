package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.ClienteRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.ClienteResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.ClienteMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Cliente;
import br.unitins.tp1.xadrez.e.comerce.service.ClienteService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

@Path("/clientes")
@Tag(name = "Clientes")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class ClienteResource {

    @Inject
    ClienteService service;

    @GET
    public Response findAll() {
        List<Cliente> clientes = service.findAll();
        List<ClienteResponseDTO> dtos = clientes.stream().map(ClienteMapper::toResponseDTO).toList();
        return Response.ok(dtos).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Cliente cliente = service.findById(id);
        return Response.ok(ClienteMapper.toResponseDTO(cliente)).build();
    }

    @POST
    public Response create(@Valid ClienteRequestDTO dto) {
        Cliente cliente = service.create(dto);
        return Response.status(Response.Status.CREATED).entity(ClienteMapper.toResponseDTO(cliente)).build();
    }

    @PUT
    @Path("/{id}")
    public Response update(@PathParam("id") Long id, @Valid ClienteRequestDTO dto) {
        service.update(id, dto);
        return Response.noContent().build();
    }

    @DELETE
    @Path("/{id}")
    public Response delete(@PathParam("id") Long id) {
        service.delete(id);
        return Response.noContent().build();
    }
}
