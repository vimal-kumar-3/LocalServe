package com.takumi.marketplace.service.storage;

/** Private byte storage for uploaded documents, addressed by a relative key. */
public interface ObjectStore {
    void put(String key, byte[] bytes, String contentType);

    byte[] get(String key);
}
