package com.courtbooking.api.dto;

import java.math.BigDecimal;

public record DashboardSummary(
        int bookingsToday,
        int playingNow,
        BigDecimal revenueToday,
        int occupancyPct,
        int liveCount
) {
}
