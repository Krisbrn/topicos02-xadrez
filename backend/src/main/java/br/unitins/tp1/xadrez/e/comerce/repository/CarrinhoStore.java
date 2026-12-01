package br.unitins.tp1.xadrez.e.comerce.repository;

import java.time.Duration;
import java.util.Map;

import br.unitins.tp1.xadrez.e.comerce.model.CarrinhoEntry;

public interface CarrinhoStore {

    Map<Long, CarrinhoEntry> findAll(String userKey);

    CarrinhoEntry findItem(String userKey, Long jogoId);

    void putItem(String userKey, Long jogoId, CarrinhoEntry entry, Duration ttl);

    void removeItem(String userKey, Long jogoId, Duration ttl);

    void clear(String userKey);

    void touch(String userKey, Duration ttl);

    Long getTtlSeconds(String userKey);
}
