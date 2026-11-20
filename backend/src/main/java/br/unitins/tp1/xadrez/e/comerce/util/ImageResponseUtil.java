package br.unitins.tp1.xadrez.e.comerce.util;

import br.unitins.tp1.xadrez.e.comerce.service.StorageObject;
import jakarta.ws.rs.core.EntityTag;
import jakarta.ws.rs.core.Response;

public final class ImageResponseUtil {

    private ImageResponseUtil() {
    }

    public static Response ok(StorageObject image) {
        Response.ResponseBuilder builder = Response.ok(image.data(), image.contentType())
                .header("Cache-Control", "no-cache");

        if (image.eTag() != null && !image.eTag().isBlank()) {
            builder.tag(new EntityTag(image.eTag()));
        }

        return builder.build();
    }
}
