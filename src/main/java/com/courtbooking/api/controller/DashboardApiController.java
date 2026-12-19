package com.courtbooking.api.controller;

import com.courtbooking.api.dto.DashboardResponse;
import com.courtbooking.api.service.DashboardService;
import java.time.DateTimeException;
import java.time.ZoneId;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardApiController {

    private static final ZoneId FALLBACK_ZONE = ZoneId.of("UTC");

    private final DashboardService dashboardService;

    public DashboardApiController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public DashboardResponse getDashboard(@RequestParam(required = false) String tz) {
        return dashboardService.getDashboard(resolveZone(tz));
    }

    private ZoneId resolveZone(String tz) {
        if (tz == null || tz.isBlank()) {
            return FALLBACK_ZONE;
        }
        try {
            return ZoneId.of(tz);
        } catch (DateTimeException ex) {
            return FALLBACK_ZONE;
        }
    }
}
