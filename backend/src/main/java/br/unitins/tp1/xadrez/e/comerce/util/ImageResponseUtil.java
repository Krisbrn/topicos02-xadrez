package br.unitins.tp1.xadrez.e.comerce.util;

import br.unitins.tp1.xadrez.e.comerce.service.StorageObject;
import jakarta.ws.rs.core.EntityTag;
import jakarta.ws.rs.core.Request;
import jakarta.ws.rs.core.Response;

public final class ImageResponseUtil {

    public static final String CACHE_CONTROL_IMMUTABLE = "public, max-age=31536000, immutable";
    public static final String CACHE_CONTROL_NO_CACHE = "no-cache";

    private ImageResponseUtil() {
    }

    public static Response ok(StorageObject image) {
        return ok(null, image, null);
    }

    public static Response ok(Request request, StorageObject image, String requestedVersion) {
        String cacheControl = isMatchingVersion(requestedVersion, image.version())
                ? CACHE_CONTROL_IMMUTABLE
                : CACHE_CONTROL_NO_CACHE;
        return buildImageResponse(request, image, cacheControl, false);
    }

    public static Response okImmutable(StorageObject image) {
        return okImmutable(null, image);
    }

    public static Response okImmutable(Request request, StorageObject image) {
        return buildImageResponse(request, image, CACHE_CONTROL_IMMUTABLE, true);
    }

    private static Response buildImageResponse(
            Request request,
            StorageObject image,
            String cacheControl,
            boolean inlineDisposition) {
        EntityTag tag = (image.eTag() != null && !image.eTag().isBlank())
                ? new EntityTag(image.eTag())
                : null;

        if (request != null && tag != null) {
            Response.ResponseBuilder notModified = request.evaluatePreconditions(tag);
            if (notModified != null) {
                notModified
                        .header("Cache-Control", cacheControl)
                        .header("X-Content-Type-Options", "nosniff");
                if (inlineDisposition) {
                    notModified.header("Content-Disposition", "inline");
                }
                return notModified.build();
            }
        }

        byte[] data = image.data() != null ? image.data() : new byte[0];
        Response.ResponseBuilder builder = Response.ok(data, image.contentType())
                .header("Cache-Control", cacheControl)
                .header("Content-Length", data.length)
                .header("X-Content-Type-Options", "nosniff");

        if (inlineDisposition) {
            builder.header("Content-Disposition", "inline");
        }

        if (tag != null) {
            builder.tag(tag);
        }

        return builder.build();
    }

    private static boolean isMatchingVersion(String requestedVersion, String currentVersion) {
        if (requestedVersion == null || requestedVersion.isBlank()) {
            return false;
        }
        return currentVersion == null || requestedVersion.trim().equals(currentVersion);
    }
}
