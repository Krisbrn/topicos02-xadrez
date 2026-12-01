package br.unitins.tp1.xadrez.e.comerce.repository;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import br.unitins.tp1.xadrez.e.comerce.model.CarrinhoEntry;
import io.quarkus.redis.datasource.RedisDataSource;
import io.quarkus.redis.datasource.hash.HashCommands;
import io.quarkus.redis.datasource.keys.KeyCommands;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class RedisCarrinhoStore implements CarrinhoStore {

    private static final Logger LOG = Logger.getLogger(RedisCarrinhoStore.class);

    @Inject
    RedisDataSource redisDataSource;

    @Inject
    ObjectMapper objectMapper;

    @ConfigProperty(name = "app.carrinho.key-prefix", defaultValue = "gambito:cart:user:")
    String keyPrefix;

    private HashCommands<String, String, String> hashCommands() {
        return redisDataSource.hash(String.class, String.class, String.class);
    }

    private KeyCommands<String> keyCommands() {
        return redisDataSource.key(String.class);
    }

    private String redisKey(String userKey) {
        return keyPrefix + userKey;
    }

    @Override
    public Map<Long, CarrinhoEntry> findAll(String userKey) {
        try {
            Map<String, String> raw = hashCommands().hgetall(redisKey(userKey));
            Map<Long, CarrinhoEntry> result = new LinkedHashMap<>();
            if (raw == null || raw.isEmpty()) {
                return result;
            }
            for (Map.Entry<String, String> entry : raw.entrySet()) {
                try {
                    Long jogoId = Long.valueOf(entry.getKey());
                    CarrinhoEntry parsed = deserialize(entry.getValue());
                    if (parsed != null && parsed.quantidade() > 0) {
                        result.put(jogoId, parsed);
                    }
                } catch (NumberFormatException ex) {
                    LOG.warnf("Campo inválido encontrado no carrinho Redis (%s): %s", userKey, entry.getKey());
                }
            }
            return result;
        } catch (RuntimeException ex) {
            throw unavailable(ex);
        }
    }

    @Override
    public CarrinhoEntry findItem(String userKey, Long jogoId) {
        try {
            String raw = hashCommands().hget(redisKey(userKey), String.valueOf(jogoId));
            return raw == null ? null : deserialize(raw);
        } catch (RuntimeException ex) {
            throw unavailable(ex);
        }
    }

    @Override
    public void putItem(String userKey, Long jogoId, CarrinhoEntry entry, Duration ttl) {
        try {
            String key = redisKey(userKey);
            hashCommands().hset(key, String.valueOf(jogoId), serialize(entry));
            applyTtl(key, ttl);
        } catch (RuntimeException ex) {
            throw unavailable(ex);
        }
    }

    @Override
    public void removeItem(String userKey, Long jogoId, Duration ttl) {
        try {
            String key = redisKey(userKey);
            hashCommands().hdel(key, String.valueOf(jogoId));
            if (hashCommands().hlen(key) == 0) {
                keyCommands().del(key);
            } else {
                applyTtl(key, ttl);
            }
        } catch (RuntimeException ex) {
            throw unavailable(ex);
        }
    }

    @Override
    public void clear(String userKey) {
        try {
            keyCommands().del(redisKey(userKey));
        } catch (RuntimeException ex) {
            throw unavailable(ex);
        }
    }

    @Override
    public void touch(String userKey, Duration ttl) {
        try {
            applyTtl(redisKey(userKey), ttl);
        } catch (RuntimeException ex) {
            throw unavailable(ex);
        }
    }

    @Override
    public Long getTtlSeconds(String userKey) {
        try {
            long ttl = keyCommands().ttl(redisKey(userKey));
            return ttl > 0 ? ttl : null;
        } catch (RuntimeException ex) {
            throw unavailable(ex);
        }
    }

    private void applyTtl(String key, Duration ttl) {
        if (ttl != null && !ttl.isZero() && !ttl.isNegative()) {
            keyCommands().expire(key, ttl);
        }
    }

    private String serialize(CarrinhoEntry entry) {
        try {
            return objectMapper.writeValueAsString(entry);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Erro ao serializar item do carrinho", ex);
        }
    }

    private CarrinhoEntry deserialize(String raw) {
        try {
            CarrinhoEntry entry = objectMapper.readValue(raw, CarrinhoEntry.class);
            if (entry.adicionadoEm() == null) {
                return new CarrinhoEntry(entry.quantidade(), Instant.now());
            }
            return entry;
        } catch (JsonProcessingException ex) {
            LOG.warnf("Erro ao desserializar item do carrinho no Redis: %s", raw);
            return null;
        }
    }

    private WebApplicationException unavailable(RuntimeException ex) {
        LOG.error("Falha ao acessar o RedisDB para operações do carrinho", ex);
        return new WebApplicationException(
                "Serviço de carrinho temporariamente indisponível. Tente novamente em instantes.",
                Response.Status.SERVICE_UNAVAILABLE);
    }
}
