package server;

import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Executors;

public final class NexusArenaServer {
  private static final Map<String, String> CONTENT_TYPES =
      Map.ofEntries(
          Map.entry("html", "text/html; charset=utf-8"),
          Map.entry("css", "text/css; charset=utf-8"),
          Map.entry("js", "application/javascript; charset=utf-8"),
          Map.entry("json", "application/json; charset=utf-8"),
          Map.entry("svg", "image/svg+xml"),
          Map.entry("png", "image/png"),
          Map.entry("jpg", "image/jpeg"),
          Map.entry("jpeg", "image/jpeg"),
          Map.entry("webp", "image/webp"),
          Map.entry("gif", "image/gif"),
          Map.entry("ico", "image/x-icon"));

  public static void main(String[] args) throws Exception {
    int port = 8080;
    if (args.length > 0) {
      try {
        port = Integer.parseInt(args[0]);
      } catch (NumberFormatException ignored) {
        // default
      }
    }

    Path webRoot = Path.of("src", "main", "resources", "static").toAbsolutePath().normalize();
    if (!Files.isDirectory(webRoot)) {
      System.err.println("Static web root not found: " + webRoot);
      System.exit(1);
    }

    HttpServer server = HttpServer.create(new InetSocketAddress("localhost", port), 0);
    server.setExecutor(Executors.newFixedThreadPool(Math.max(4, Runtime.getRuntime().availableProcessors())));

    server.createContext("/api/status", exchange -> {
      if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
        send(exchange, 405, "application/json; charset=utf-8", "{\"error\":\"method_not_allowed\"}");
        return;
      }
      String json =
          "{\"app\":\"NEXUS ARENA\",\"status\":\"ok\",\"time\":\""
              + Instant.now().toString()
              + "\"}";
      send(exchange, 200, "application/json; charset=utf-8", json);
    });

    server.createContext(
        "/",
        new StaticHandler(
            webRoot,
            "/index.html",
            true // allow directory index
            ));

    System.out.println("NEXUS ARENA running at http://localhost:" + port + "/");
    System.out.println("Web root: " + webRoot);
    server.start();
  }

  private static final class StaticHandler implements HttpHandler {
    private final Path root;
    private final String indexPath;
    private final boolean allowDirectoryIndex;

    private StaticHandler(Path root, String indexPath, boolean allowDirectoryIndex) {
      this.root = root;
      this.indexPath = indexPath;
      this.allowDirectoryIndex = allowDirectoryIndex;
    }

    @Override
    public void handle(HttpExchange exchange) throws IOException {
      if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())
          && !"HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
        send(exchange, 405, "text/plain; charset=utf-8", "Method Not Allowed");
        return;
      }

      URI uri = exchange.getRequestURI();
      String rawPath = uri.getPath() == null ? "/" : uri.getPath();
      if (rawPath.contains("..")) {
        send(exchange, 400, "text/plain; charset=utf-8", "Bad Request");
        return;
      }

      String path = rawPath;
      if (allowDirectoryIndex && (path.equals("/") || path.endsWith("/"))) {
        path = (path.endsWith("/") ? path : (path + "/")) + indexPath.replaceFirst("^/", "");
      }

      Path target = root.resolve(path.replaceFirst("^/", "")).normalize();
      if (!target.startsWith(root)) {
        send(exchange, 403, "text/plain; charset=utf-8", "Forbidden");
        return;
      }

      if (!Files.exists(target) || Files.isDirectory(target)) {
        send(exchange, 404, "text/plain; charset=utf-8", "Not Found");
        return;
      }

      String ext = extension(target.getFileName().toString());
      String contentType = CONTENT_TYPES.getOrDefault(ext, "application/octet-stream");

      Headers h = exchange.getResponseHeaders();
      h.set("Content-Type", contentType);
      h.set("Cache-Control", "no-store");
      h.set("X-Content-Type-Options", "nosniff");

      long len = Files.size(target);
      if ("HEAD".equalsIgnoreCase(exchange.getRequestMethod())) {
        exchange.sendResponseHeaders(200, -1);
        exchange.close();
        return;
      }

      exchange.sendResponseHeaders(200, len);
      try (OutputStream os = exchange.getResponseBody(); InputStream in = Files.newInputStream(target)) {
        in.transferTo(os);
      }
    }
  }

  private static String extension(String name) {
    int i = name.lastIndexOf('.');
    if (i < 0 || i == name.length() - 1) return "";
    return name.substring(i + 1).toLowerCase(Locale.ROOT);
  }

  private static void send(HttpExchange exchange, int code, String contentType, String body)
      throws IOException {
    byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
    exchange.getResponseHeaders().set("Content-Type", contentType);
    exchange.getResponseHeaders().set("Cache-Control", "no-store");
    exchange.sendResponseHeaders(code, bytes.length);
    try (OutputStream os = exchange.getResponseBody()) {
      os.write(bytes);
    }
  }
}

