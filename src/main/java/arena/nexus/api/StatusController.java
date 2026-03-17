package arena.nexus.api;

import java.time.Instant;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class StatusController {
  @GetMapping("/api/status")
  public Map<String, Object> status() {
    return Map.of("app", "NEXUS ARENA", "status", "ok", "time", Instant.now().toString());
  }
}

