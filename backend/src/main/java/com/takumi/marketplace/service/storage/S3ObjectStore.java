package com.takumi.marketplace.service.storage;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Minimal client for a PRIVATE bucket on any S3-compatible service (Backblaze B2, Cloudflare R2,
 * Supabase Storage, AWS S3), using path-style URLs and AWS Signature Version 4.
 * No public URLs are created; documents are only returned through the authenticated admin API.
 */
public class S3ObjectStore implements ObjectStore {

    private static final DateTimeFormatter AMZ_DATE =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);

    private final String endpoint;
    private final String region;
    private final String bucket;
    private final String accessKey;
    private final String secretKey;
    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public S3ObjectStore(String endpoint, String region, String bucket, String accessKey, String secretKey) {
        this.endpoint = require("S3_ENDPOINT", endpoint).replaceAll("/+$", "");
        this.region = require("S3_REGION", region);
        this.bucket = require("S3_BUCKET", bucket);
        this.accessKey = require("S3_ACCESS_KEY_ID", accessKey);
        this.secretKey = require("S3_SECRET_ACCESS_KEY", secretKey);
    }

    @Override
    public void put(String key, byte[] bytes, String contentType) {
        HttpResponse<byte[]> response = send("PUT", key, bytes, contentType);
        if (response.statusCode() / 100 != 2) {
            throw new IllegalStateException(
                    "Failed to persist document to object storage (HTTP " + response.statusCode() + ").");
        }
    }

    @Override
    public byte[] get(String key) {
        HttpResponse<byte[]> response = send("GET", key, new byte[0], null);
        if (response.statusCode() == 404) {
            throw new IllegalStateException("Stored document file was not found in object storage.");
        }
        if (response.statusCode() / 100 != 2) {
            throw new IllegalStateException(
                    "Failed to read stored document file (HTTP " + response.statusCode() + ").");
        }
        return response.body();
    }

    private HttpResponse<byte[]> send(String method, String key, byte[] body, String contentType) {
        URI uri = objectUri(key);
        String amzDate = AMZ_DATE.format(Instant.now());
        String payloadHash = sha256Hex(body);
        HttpRequest.Builder request = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(60))
                .header("x-amz-date", amzDate)
                .header("x-amz-content-sha256", payloadHash)
                .header("Authorization", authorization(method, uri, amzDate, payloadHash));
        if (contentType != null) {
            request.header("Content-Type", contentType);
        }
        request.method(method, "PUT".equals(method)
                ? HttpRequest.BodyPublishers.ofByteArray(body)
                : HttpRequest.BodyPublishers.noBody());
        try {
            return http.send(request.build(), HttpResponse.BodyHandlers.ofByteArray());
        } catch (IOException ex) {
            throw new IllegalStateException("Object storage is unreachable.", ex);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Object storage request was interrupted.", ex);
        }
    }

    URI objectUri(String key) {
        if (key == null || key.isBlank() || key.startsWith("/")) {
            throw new IllegalArgumentException("Invalid document storage key.");
        }
        StringBuilder url = new StringBuilder(endpoint).append('/').append(encode(bucket));
        for (String segment : key.split("/", -1)) {
            if (segment.isEmpty() || segment.equals(".") || segment.equals("..")) {
                throw new IllegalArgumentException("Invalid document storage key.");
            }
            url.append('/').append(encode(segment));
        }
        return URI.create(url.toString());
    }

    String authorization(String method, URI uri, String amzDate, String payloadHash) {
        String host = uri.getPort() == -1 ? uri.getHost() : uri.getHost() + ":" + uri.getPort();
        String signedHeaders = "host;x-amz-content-sha256;x-amz-date";
        String canonicalRequest = method + "\n"
                + uri.getRawPath() + "\n"
                + "\n"
                + "host:" + host + "\n"
                + "x-amz-content-sha256:" + payloadHash + "\n"
                + "x-amz-date:" + amzDate + "\n"
                + "\n"
                + signedHeaders + "\n"
                + payloadHash;
        String date = amzDate.substring(0, 8);
        String scope = date + "/" + region + "/s3/aws4_request";
        String stringToSign = "AWS4-HMAC-SHA256\n" + amzDate + "\n" + scope + "\n"
                + sha256Hex(canonicalRequest.getBytes(StandardCharsets.UTF_8));
        byte[] signingKey = hmac(hmac(hmac(hmac(
                ("AWS4" + secretKey).getBytes(StandardCharsets.UTF_8), date), region), "s3"), "aws4_request");
        return "AWS4-HMAC-SHA256 Credential=" + accessKey + "/" + scope
                + ", SignedHeaders=" + signedHeaders
                + ", Signature=" + HexFormat.of().formatHex(hmac(signingKey, stringToSign));
    }

    private static String encode(String segment) {
        StringBuilder out = new StringBuilder();
        for (byte b : segment.getBytes(StandardCharsets.UTF_8)) {
            char c = (char) (b & 0xff);
            if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')
                    || c == '-' || c == '.' || c == '_' || c == '~') {
                out.append(c);
            } else {
                out.append('%').append(String.format("%02X", b & 0xff));
            }
        }
        return out.toString();
    }

    private static String sha256Hex(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static byte[] hmac(byte[] key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static String require(String name, String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(name + " must be set when UPLOAD_STORAGE=s3.");
        }
        return value.trim();
    }
}
